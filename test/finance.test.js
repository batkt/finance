import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { start } from "./helper.js";
import { checkUri } from "../lib/mongodb.js";
import {
  checkTokenLedger, createToken, login, register, requireIntegration, requireMember, revokeToken, signSession, userFromSession,
} from "../lib/auth.js";
import { addAccount } from "../lib/finance/accounts.js";
import { addLedger, addMember, createOrganization } from "../lib/finance/ledger.js";
import { recordTransaction, voidIntegration, voidManual } from "../lib/finance/transaction.js";
import { getDaily, getDebts, getReports } from "../lib/finance/reports.js";
import { shiftMonth } from "../lib/date.js";
import { listReconciliations, saveReconciliation } from "../lib/finance/reconcile.js";
import { consumeLoginCode, createLoginCode } from "../lib/zevtabsLogin.js";
import { provision, requireProvisionKey } from "../lib/provision.js";
import { financeBaaz } from "../lib/tenant.js";
import { connectParking, mapParkingType, syncAllParking, syncParking } from "../lib/sources/parking.js";
import { parseParking } from "../lib/sources/parkingApi.js";
import { formatMoney } from "../lib/finance/money.js";
import { syncInput, transactionInput } from "../lib/validators/index.js";

let m, stop, owner, other, org, pos, parkease;
let n = 0;
const add = (over, who = { source: "manual", createdBy: owner._id }) =>
  recordTransaction(
    m,
    transactionInput.parse({ eventId: `E-${++n}`, ledgerId: String(pos._id), date: "2026-02-10", ...over }),
    who
  );
const status = (code) => (err) => err.status === code;

before(async () => {
  ({ m, stop } = await start());
  owner = await register(m, { name: "Эзэн", email: "a@example.com", password: "password-123" });
  other = await register(m, { name: "Бусад", email: "b@example.com", password: "password-123" });
  org = await createOrganization(m, owner._id, { name: "Дэлгүүр", type: "business", systems: ["pos", "parkease"] });
  pos = await m.Ledger.findOne({ organizationId: org._id, system: "pos" });
  parkease = await m.Ledger.findOne({ organizationId: org._id, system: "parkease" });
});
after(() => stop?.());

test("дөрвөн тайлан зөв гарч, хоорондоо таарна", async () => {
  await add({ type: "opening_money", amount: 1000, date: "2026-01-01" });
  await add({ type: "income", amount: 500, date: "2026-01-15" });
  await add({ type: "income", amount: 300.1 });
  await add({ type: "income", amount: 0.2 });
  await add({ type: "income", amount: 200, paymentMethod: "credit", counterparty: "Бат" });
  await add({ type: "receivable_payment", amount: 50, counterparty: "Бат", paymentMethod: "bank" });
  await add({ type: "income_refund", amount: 100 });
  await add({ type: "expense", amount: 120, category: "6020" });
  await add({ type: "expense", amount: 80, paymentMethod: "credit", counterparty: "Нийлүүлэгч" });
  await add({ type: "asset_purchase", amount: 400 });
  await add({ type: "loan_received", amount: 600, paymentMethod: "bank" });
  await add({ type: "drawing", amount: 30 });
  await add({ type: "transfer", amount: 100, moneyAccount: "1010", targetAccount: "1020" });
  await add({ type: "income", amount: 70, ledgerId: String(parkease._id) });

  const period = { organizationId: org._id, from: "2026-02-01", to: "2026-02-28" };
  const r = await getReports(m, { ...period, ledgerId: pos._id });
  assert.equal(r.incomeStatement.totalIncome, 40030);
  assert.equal(r.incomeStatement.totalExpense, 20000);
  assert.equal(r.incomeStatement.profit, 20030);
  assert.equal(r.cashFlow.opening, 150000);
  assert.equal(r.cashFlow.sections.operating.total, 13030); // 300.3 + 50 - 100 - 120
  assert.equal(r.cashFlow.sections.investing.total, -40000);
  assert.equal(r.cashFlow.sections.financing.total, 57000);
  assert.equal(r.cashFlow.closing, 180030);
  assert.equal(Object.values(r.cashFlow.sections).reduce((s, x) => s + x.total, 0), r.cashFlow.change);
  assert.equal(r.balanceSheet.totalAssets, 180030 + 15000 + 40000);
  assert.equal(r.balanceSheet.totalLiabilities, 8000 + 60000);
  assert.equal(r.balanceSheet.totalEquity, 150000 + 20030 - 3000);
  assert.ok(r.balanceSheet.balanced);

  const all = await getReports(m, period);
  assert.equal(all.incomeStatement.totalIncome, 47030);
  assert.ok(all.balanceSheet.balanced);

  // Графикийн өдрийн дүн орлогын тайлантай таарна, гүйлгээгүй өдөр 0
  const daily = await getDaily(m, { ...period, ledgerId: pos._id, from: "2026-02-09", to: "2026-02-11" });
  assert.deepEqual(daily, [
    { date: "2026-02-09", income: 0, expense: 0 },
    { date: "2026-02-10", income: 40030, expense: 20000 },
    { date: "2026-02-11", income: 0, expense: 0 },
  ]);
  assert.equal(shiftMonth("2026-03-31", -1), "2026-02-28");
  assert.equal(shiftMonth("2026-01-15", -1), "2025-12-15");

  assert.deepEqual(await getDebts(m, { organizationId: org._id, ledgerId: pos._id }), {
    receivable: [{ counterparty: "Бат", amount: 15000 }],
    payable: [{ counterparty: "Нийлүүлэгч", amount: 8000 }],
  });
});

test("зэрэг ирсэн ижил eventId нэг удаа бүртгэгдэнэ, өөр дүнтэй бол 409", async () => {
  const input = { eventId: "POS-10001", type: "income", amount: 150000 };
  const results = await Promise.all(Array.from({ length: 8 }, () => add(input)));
  assert.equal(results.filter((r) => !r.duplicate).length, 1);
  assert.equal(await m.Transaction.countDocuments({ eventId: "POS-10001" }), 1);
  await assert.rejects(add({ ...input, amount: 1 }), status(409));
  await voidManual(m, owner._id, results[0].transaction._id, { ledgerId: pos._id, reason: "тест" });
});

test("буруу данс, харилцагчгүй зээл, буруу огноо, дүнг хүлээж авахгүй", async () => {
  await assert.rejects(add({ type: "income", amount: 1, category: "6020" }), status(400));
  await assert.rejects(add({ type: "income", amount: 1, moneyAccount: "1200" }), status(400));
  await assert.rejects(add({ type: "income", amount: 1, paymentMethod: "credit" }), status(400));
  await assert.rejects(add({ type: "transfer", amount: 1, moneyAccount: "1010", targetAccount: "1010" }), status(400));
  const base = { eventId: "x", ledgerId: String(pos._id), type: "income", amount: 1 };
  const bad = [
    { date: "2999-01-01" }, { date: "2026-02-30" }, { amount: 1.234 }, { amount: -5 }, { amount: "5" },
    { currency: "USD" }, { ledgerId: { $ne: null } },
  ];
  for (const b of bad) assert.equal(transactionInput.safeParse({ ...base, ...b }).success, false, JSON.stringify(b));
});

test("өөр байгууллагын хэрэглэгч хандаж чадахгүй, viewer бичиж чадахгүй", async () => {
  const asOther = { source: "manual", createdBy: other._id };
  const member = { organizationId: org._id, email: "b@example.com", role: "viewer" };
  await assert.rejects(add({ type: "income", amount: 1 }, asOther), status(404));
  await assert.rejects(requireMember(m, other._id, org._id), status(404));
  await assert.rejects(createToken(m, other._id, pos._id), status(404));
  await addMember(m, owner._id, member);
  await assert.rejects(add({ type: "income", amount: 1 }, asOther), status(403));
  await assert.rejects(addMember(m, owner._id, member), status(409));
  await assert.rejects(addLedger(m, owner._id, { organizationId: org._id, system: "personal" }), status(400));
});

test("интеграци: токен, тулгалт, цуцлалт", async () => {
  const { id, token } = await createToken(m, owner._id, parkease._id);
  const t = await requireIntegration(m, `Bearer ${token}`);
  assert.throws(() => checkTokenLedger(t, String(pos._id)), status(403));
  const who = { source: "integration", createdBy: t._id };
  const ledgerId = String(parkease._id);
  const day = { from: "2026-03-01", to: "2026-03-01" };
  const { transaction } = await add({ eventId: "P-1", ledgerId, type: "income", amount: 5000, date: day.from }, who);
  await add({ eventId: "P-2", ledgerId, type: "income_refund", amount: 1000, date: day.from }, who);
  await add({ ledgerId, type: "expense", amount: 999, date: day.from }); // гараар: тулгалтад орохгүй

  assert.equal((await saveReconciliation(m, t, { ...day, income: 4000, expense: 0, count: 2 })).matched, true);
  await assert.rejects(voidManual(m, owner._id, transaction._id, { ledgerId, reason: "x" }), status(409));
  await voidIntegration(m, t, { eventId: "P-1", reason: "буцаалт" });
  assert.equal((await voidIntegration(m, t, { eventId: "P-1", reason: "давталт" })).voidReason, "буцаалт");
  const [rec] = await listReconciliations(m, { organizationId: org._id });
  assert.equal(rec.matched, false);
  assert.equal(rec.finance.income, -100000);

  await revokeToken(m, owner._id, id);
  await assert.rejects(requireIntegration(m, `Bearer ${token}`), status(401));
});

test("нэвтрэлт: session, буруу нууц үгийн түгжээ", async () => {
  const email = "b@example.com";
  const user = await login(m, { email, password: "password-123" });
  assert.equal(String((await userFromSession(m, signSession(user._id)))._id), String(user._id));
  assert.equal(await userFromSession(m, "хуурамч"), null);
  for (let i = 0; i < 10; i++) await assert.rejects(login(m, { email, password: "буруу" }), status(401));
  await assert.rejects(login(m, { email, password: "password-123" }), status(429));
});

test("ерөнхий бааз руу холбогдохоос татгалзана", () => {
  assert.throws(() => checkUri("mongodb://u:p@h:1/turees?authSource=admin"));
  assert.throws(() => checkUri("mongodb://h:1/"));
  checkUri("mongodb://u:p@h:1,h2:1/zevfinance?replicaSet=rs0");
});

test("ZevTabs: cadminFsm → cadminFinance тусдаа бааз, давхардахгүй, унтраахад хаагдана", async () => {
  assert.equal(financeBaaz("cadmin"), "cadminFinance");
  assert.equal(financeBaaz("cadminFsm"), "cadminFinance");
  const A = "612f457d185280db676d0b51";
  const B = "612f457d185280db676d0b52";
  const on = { zevtabsId: A, active: true, name: "cadmin", register: "1234567", baaziinNer: "cadminFsm", server: "turees", system: "turees" };
  const results = await Promise.all([provision(m, on), provision(m, on), provision(m, on)]);
  assert.equal(results.filter((r) => r.created).length, 1);
  assert.equal((await provision(m, { ...on, zevtabsId: B, baaziinNer: "cadmin" })).created, false);
  await assert.rejects(provision(m, { ...on, register: "7654321", baaziinNer: "CADMIN" }), status(409));
  await assert.rejects(provision(m, { ...on, server: "unknown" }), status(503));

  const org = await m.Organization.findOne({ baaz: "cadminFinance" });
  const ledger = await m.Ledger.findOne({ organizationId: org._id });
  await m.Organization.updateOne({ _id: org._id }, { $push: { members: { userId: owner._id, role: "owner" } } });
  const { transaction } = await add({ ledgerId: String(ledger._id), type: "income", amount: 10 });
  // Өгөгдөл зөвхөн өөрийн бааз дээр
  const tenantDb = m.User.db.getClient().db("cadminFinance");
  assert.equal(await tenantDb.collection("transactions").countDocuments(), 1);
  assert.equal(await tenantDb.collection("accounts").countDocuments({ organizationId: { $ne: org._id } }), 0);
  assert.equal(await m.Transaction.countDocuments({ organizationId: org._id }), 0);
  const r = await getReports(m, { organizationId: org._id, from: "2026-02-01", to: "2026-02-28" });
  assert.equal(r.incomeStatement.profit, 1000);
  await voidManual(m, owner._id, transaction._id, { ledgerId: ledger._id, reason: "тест" });

  await provision(m, { zevtabsId: A, active: false }); // B ашигласаар байна
  await add({ ledgerId: String(ledger._id), type: "income", amount: 5 });
  await provision(m, { zevtabsId: B, active: false });
  await assert.rejects(add({ ledgerId: String(ledger._id), type: "income", amount: 5 }), status(403));
  await provision(m, on);
  await add({ ledgerId: String(ledger._id), type: "income", amount: 5 });
  assert.equal(await tenantDb.collection("transactions").countDocuments(), 3);

  assert.throws(() => requireProvisionKey("Bearer буруу"), status(401));
  requireProvisionKey("Bearer " + "p".repeat(40));
});

test("зогсоол: татах, НӨАТ салгах, давхардахгүй, засвар, танихгүй төрөл, хоосон өдөр", async (ctx) => {
  const org = await createOrganization(m, owner._id, { name: "Зогсоол", type: "business", systems: ["parkease"] });
  const { _id } = await m.Ledger.findOne({ organizationId: org._id });
  const ledgerId = String(_id);
  const token = "aaa.bbb.ccc";
  const connect = (who = owner) => connectParking(m, who._id, { ledgerId, token, vat: true });
  let data = [];
  let httpStatus = 200;
  const urls = [];
  ctx.mock.method(globalThis, "fetch", async (url, init) => {
    urls.push(url);
    assert.equal(init.headers.Authorization, `bearer ${token}`);
    return Response.json({ msg: "", turul: "Parking", data }, { status: httpStatus });
  });

  const inbound = await createToken(m, owner._id, ledgerId);
  await assert.rejects(connect(), status(409));
  await revokeToken(m, owner._id, inbound.id);
  await assert.rejects(connect(other), status(404));
  httpStatus = 401;
  await assert.rejects(connect(), status(422));
  httpStatus = 200;
  await connect();
  await assert.rejects(createToken(m, owner._id, ledgerId), status(409));
  assert.ok(!(await m.Source.findOne({ ledgerId }).select("+tokenEnc")).tokenEnc.includes(token));

  const day = { ledgerId, from: "2026-03-01", to: "2026-03-01" };
  const pull = async () => (await syncParking(m, owner._id, day))[0];
  const posted = () => m.Transaction.countDocuments({ ledgerId, status: "posted" });
  const reports = () => getReports(m, { organizationId: org._id, from: day.from, to: day.to });
  data = [
    { currency: "MNT", toki: 1100, qpay: 2200 },
    { ajiltanRegister: "УБ1", ajiltanNer: "Бат", belen: 5500, khaan: 3300, khungulult: 900, "Хөнгөлөлт/ 2 цаг": 800, "Үнэгүй": 0 },
    { ajiltanNer: "Дорж", belen: 1100 },
  ];
  await Promise.all([pull(), pull()]); // зэрэг татсан ч давхардахгүй
  assert.equal((await pull()).status, "ok");
  assert.equal(await posted(), 5);
  assert.match(urls.at(-1), /Parking\/2026-02-28T16:00:00\.000Z\/2026-03-01T15:59:59\.999Z$/);
  assert.equal((await pull()).message, "Өөрчлөлтгүй");

  let r = await reports();
  assert.equal(r.incomeStatement.totalIncome, 1200000); // 13,200 - НӨАТ 1,200
  assert.equal(r.cashFlow.closing, 1320000);
  assert.equal(r.accounts.find((a) => a.role === "vat").closing, 120000);
  assert.equal(r.accounts.find((a) => a.code === "1010").closing, 660000);
  assert.ok(r.balanceSheet.balanced);
  await add({ ledgerId, type: "vat_payment", amount: 1200, paymentMethod: "bank", date: day.to });
  r = await reports();
  assert.equal(r.accounts.find((a) => a.role === "vat").closing, 0);
  assert.equal(r.cashFlow.sections.operating.total, r.cashFlow.change);
  assert.ok(r.balanceSheet.balanced);

  data[1].belen = 6600; // эх системд засав
  data.pop();
  assert.equal((await pull()).income, 1320000);
  data[1].belen = 5500; // буцаагаад хуучин дүн рүү
  assert.equal((await pull()).income, 1210000);
  assert.equal(await posted(), 4 + 1);

  data[0].tseneglelt = 700;
  assert.equal((await pull()).status, "unknown");
  assert.equal(await posted(), 5);
  const map = (to) => mapParkingType(m, owner._id, { ledgerId, type: "tseneglelt", to });
  await assert.rejects(map("4000"), status(400));
  await map("1020");
  assert.equal((await pull()).income, 1280000);
  await map("skip");
  assert.equal((await pull()).income, 1210000);
  assert.equal((await m.Source.findOne({ ledgerId })).mapping.length, 1);

  data = {};
  assert.equal((await pull()).status, "empty");
  assert.deepEqual(await syncAllParking(m), { ok: 1, failed: 0 });
  httpStatus = 500;
  assert.deepEqual(await syncAllParking(m), { ok: 0, failed: 1 });
  assert.equal(await posted(), 5);

  assert.throws(() => parseParking({ turul: "Rent", data: [] }), status(502));
  assert.throws(() => parseParking({ turul: "Parking", data: [{ belen: "5" }] }), status(502));
  assert.equal(syncInput.safeParse({ ...day, to: "2999-01-01" }).success, false);
  assert.equal(syncInput.safeParse({ ...day, to: "2026-04-01" }).success, false);
  assert.equal(syncInput.safeParse({ ...day, from: "буруу" }).success, false);
  assert.equal(syncInput.safeParse({ ...day, to: "2026-03-31" }).success, true);
});

test("зогсоол: 2026-10-01-ний бодит хариу Turees-ийн тайлантай таарна", async (ctx) => {
  const org = await createOrganization(m, owner._id, { name: "Бодит", type: "business", systems: ["parkease"] });
  const ledgerId = String((await m.Ledger.findOne({ organizationId: org._id }))._id);
  const barilgiinId = "6417dd077ea800d9021a2365";
  const data = [
    { currency: "MNT", DotorQR: 313000, toki: 320000, GadaaQR: 363500 },
    { ajiltanRegister: "систем", ajiltanNer: "систем" },
    { ajiltanRegister: "qpaySticker", ajiltanNer: "qpaySticker" },
    { ajiltanRegister: "A", ajiltanNer: "Зогсоол-2", khariltsakhC2: 46500, khaan: 142500, belen: 159500 },
    { ajiltanRegister: "B", ajiltanNer: "Зогсоол С1", khariltsakhC1: 61000, tdbPos: 171000, belen: 231000 },
  ];
  ctx.mock.method(globalThis, "fetch", async (url) => {
    assert.ok(url.endsWith("/" + barilgiinId));
    return Response.json({ msg: "Амжилттай", turul: "Parking", data });
  });
  await connectParking(m, owner._id, { ledgerId, token: "a.b.c", vat: false, barilgiinId });
  const day = { ledgerId, from: "2026-10-01", to: "2026-10-01" };
  const [first] = await syncParking(m, owner._id, day);
  assert.equal(first.status, "ok");
  assert.equal(first.income, 180800000); // Гадаа, Дотор QR, карт, бэлэн, данс, Токи
  const balance = async () => {
    const { accounts } = await getReports(m, { organizationId: org._id, from: day.from, to: day.to });
    return (code) => accounts.find((a) => a.code === code)?.closing;
  };
  let of = await balance();
  assert.equal(of("1010"), 39050000);
  assert.equal(of("1020"), 141750000);

  await addAccount(m, owner._id, { organizationId: org._id, code: "1021", name: "ХХБ", role: "bank" });
  for (const type of ["khariltsakhC1", "tdbPos"]) await mapParkingType(m, owner._id, { ledgerId, type, to: "1021" });
  assert.equal((await syncParking(m, owner._id, day))[0].income, 180800000);
  of = await balance();
  assert.equal(of("1021"), 23200000);
  assert.equal(of("1020"), 118550000);
});

test("ZevTabs тусдаа санхүү: эзэмшигч, нэг удаагийн нэвтрэлт", async (ctx) => {
  const zevtabsId = "612f457d185280db676d0b71";
  const on = {
    zevtabsId, active: true, name: "Санхүү ХХК", register: "8888888", baaziinNer: "sankhuuOrg",
    server: "finance", system: "parkease",
    owner: { email: "Owner@Sankhuu.mn", name: "Эзэн", password: "nuuts-123" },
  };
  await Promise.all([provision(m, on), provision(m, on)]);
  const org = await m.Organization.findOne({ baaz: "sankhuuOrgFinance" }).lean();
  assert.equal(org.server, "finance");
  const user = await login(m, { email: "owner@sankhuu.mn", password: "nuuts-123" });
  assert.deepEqual(org.members.map((x) => [String(x.userId), x.role]), [[String(user._id), "owner"]]);
  // Бүртгэлтэй хэрэглэгчийн нууц үгийг admin сольж чадахгүй
  await provision(m, { ...on, owner: { ...on.owner, password: "өөр" } });
  await login(m, { email: "owner@sankhuu.mn", password: "nuuts-123" });
  assert.equal((await m.Organization.findById(org._id).lean()).members.length, 1);

  // Нэвтрэх код: регистр таарна, нэг л удаа, 60 секунд
  const zevtabsAjiltan = { id: "a1", ner: "Админ" };
  await assert.rejects(createLoginCode(m, { zevtabsId, register: "1111111", zevtabsAjiltan }), status(404));
  const { code } = await createLoginCode(m, { zevtabsId, register: "8888888", zevtabsAjiltan });
  const found = await consumeLoginCode(m, code);
  assert.equal(String(found.user._id), String(user._id));
  assert.equal(String(found.organizationId), String(org._id));
  assert.equal(await consumeLoginCode(m, code), null);
  assert.equal(await consumeLoginCode(m, "буруу"), null);
  const expired = await createLoginCode(m, { zevtabsId, register: "8888888", zevtabsAjiltan });
  await m.LoginCode.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
  assert.equal(await consumeLoginCode(m, expired.code), null);

  // Эзэмшигч Parkease дэвтэрт зогсоол холбож чадна
  const ledgerId = String((await m.Ledger.findOne({ organizationId: org._id, system: "parkease" }))._id);
  ctx.mock.method(globalThis, "fetch", async () => Response.json({ turul: "Parking", data: {} }));
  await connectParking(m, user._id, { ledgerId, token: "a.b.c", vat: false });
  assert.ok(await m.Source.exists({ ledgerId }));

  // Унтраасны дараа ZevTabs-аас нэвтрэхгүй
  await provision(m, { zevtabsId, active: false });
  await assert.rejects(createLoginCode(m, { zevtabsId, register: "8888888", zevtabsAjiltan }), status(404));
});

test("Дүн үргэлж 2 оронтой", () => {
  assert.equal(formatMoney(150000000), "1,500,000.00");
  assert.equal(formatMoney(12345), "123.45");
  assert.equal(formatMoney(0), "0.00");
  assert.equal(formatMoney(-50), "−0.50");
});
