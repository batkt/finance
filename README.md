# ZevFinance

POS, Pharma, Parkease, Rently, Turees, AmarHome системүүдийн дундын санхүү. Орлого, зарлагын нийт дүнг бүртгэхэд
давхар бичилт болон санхүүгийн 4 тайлан автоматаар гарна. Эх системийн журналыг уншихгүй, өөрчлөхгүй.

## Ажиллуулах

```
cp .env.example .env     # MONGODB_URI (тусдаа zevfinance бааз), JWT_SECRET
npm install
npm run dev              # эсвэл npm run dev:memory: түр баазтай, хаахад өгөгдөл устана
npm test
```

`zevbackv2` нь компанийн Verdaccio registry-д байдаг.

Сервер дээр (`finance.zevtabs.mn` → Nginx → `127.0.0.1:3010`):

```
npm install && npm run build
pm2 start ecosystem.config.cjs && pm2 save
# шинэчлэхдээ: git pull && npm install && npm run build && pm2 reload zevfinance
```

## Интеграци

Тохиргоо хэсэгт систем бүрд токен үүсгэж, зөвхөн тухайн системийн backend дээр хадгална.
Дүн төгрөгөөр, огноо Улаанбаатарын `YYYY-MM-DD`.

```js
const call = (path, body) =>
  fetch(`https://finance.zevtabs.mn/api/v1/integrations/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.FINANCE_TOKEN}` },
    body: JSON.stringify(body),
  });

await call("transactions", { eventId: "POS-10001", ledgerId, type: "income", amount: 150000, currency: "MNT", paymentMethod: "cash", date: "2026-12-03" });
await call("transactions/void", { ledgerId, eventId: "POS-10001", reason: "Буцаалт" });
await call("reconcile", { ledgerId, from: "2026-12-03", to: "2026-12-03", income: 150000, expense: 0, count: 1 });
```

- `eventId` дэвтэр дотор давтагдашгүй. Ижил хүсэлтийг давтахад дахин бүртгэхгүй, `duplicate: true` буцаана. Өөр мэдээлэлтэй бол 409.
- `paymentMethod`: `cash`, `bank`, `card`, `qpay`, `credit` (зээлээр, `counterparty` заавал).
- `type`: `income`, `expense`, `income_refund`, `receivable_payment` г.м. Бүтэн жагсаалт `lib/finance/journal.js`.
- Тулгалтын `income` нь буцаалт хассан дүн. `count` нь орлого, буцаалт, зарлагын гүйлгээний тоо.
- Гүйлгээ бүрээр эсвэл өдрийн нийт дүнгээр илгээж болно. Хоёуланг нь илгээвэл орлого давхардана.

## Зогсоолын орлого татах

Diamond-ын ашигладаг `GET /negtgelMedeelelAvya/Parking/:ekhlekhOgnoo/:duusakhOgnoo/:barilgiinId`-ыг өдөр бүрээр уншина (`lib/sources`).
«Зогсоол» хуудсанд токен, НӨАТ-аа оруулна. Автоматаар, өдөр бүр сүүлийн 7 хоногийг:

```
30 3 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_KEY" https://finance.zevtabs.mn/api/v1/sources/cron
```

- `belen` касс; карт, QR, данс банк; хөнгөлөлт, хариулт, үнэгүй орлогод орохгүй. Танихгүй төрөлтэй өдрийг төрлийг нь сонготол бүртгэхгүй.
- `barilgiinId` заавал биш. Parking-ийн дүнг барилгаар шүүдэггүй, зөвхөн зарим барилгад төрлийг `khariltsakhC1`, `khariltsakhC2`, `tdbPos` гэж ялгадаг. Төрөл бүрийг өөр банкны дансанд холбож болно.
- Орлого нь бодит төлсөн дүн. Turees-ийн «Төлбөрийн дэлгэрэнгүй»-н үнэгүй, зөрчилтэй, төлбөртэй дүн орохгүй.
- Дахин татахад давхардахгүй. Эх дүн өөрчлөгдвөл хуучин гүйлгээг хүчингүй болгож шинээр бүртгэнэ.
- Нэг дэвтэр эсвэл татна, эсвэл токеноор хүлээж авна. Хоёуланг нь зөвшөөрөхгүй.
- tureesBack QR төлбөргүй өдөрт бэлэн орлоготой ч «Өгөгдөл байхгүй!» буцаадаг. Ийм өдрийг 0 гэж бүртгэхгүй, «Өгөгдөлгүй» гэж харуулна.
- tureesBack ажилтны нэргүй, QR жагсаалтад ороогүй төлбөрийг нэгтгэлд оруулдаггүй.

## Rently дээр тайлан харуулах

Rently → Тайлан → Санхүү. Урсгал: `turees` → `tureesBack POST /sankhuuTailanAvya` → `POST /api/v1/products/report`.

- `tureesBack/tokhirgoo/tokhirgoo.env`: `FINANCE_URL`, `FINANCE_READ_KEY` (= `READ_KEY`).
- Байгууллагыг токеноос нь олсон баазын нэр, регистрээр танина. Хоёулаа ZevTabs admin-д бүртгэсэнтэй ижил байна.
- Цэс: ZevTabs admin дээр «Санхүү ашиглах эсэх» асаалттай байгууллагын Admin болон «Санхүү» цонхны эрхтэй ажилтанд гарна. Дахин нэвтэрсний дараа харагдана.
- Rently дээр зөвхөн харна. Зарлага, эхний үлдэгдлийг ZevFinance дээр оруулна.

## Шийдвэрүүд

- Журналын мөр гүйлгээтэйгээ нэг document-д. Хагас хадгалагдахгүй, replica set шаардахгүй.
- Мөнгийг бүхэл тоогоор (төгрөг × 100) хадгална.
- Гүйлгээг засахгүй, хүчингүй болгоод шинээр бүртгэнэ.
- `lib/mongodb.js` зөвхөн `zevfinance*` нэртэй бааз зөвшөөрнө: `zevbackv2` ерөнхий бааз дээр бүх байгууллагын бааз руу холбогддог.

## ZevTabs admin-аас санхүү асаах

Харилцагчийн бүртгэлийн «Санхүү ашиглах эсэх» асаахад `systemiinUdirdlaga` нь `POST /api/v1/provision` дуудна.

- Бааз: `cadmin` → `cadminFinance`, `cadminFsm` → `cadminFinance`.
- Сервер: FSM бол `FINANCE_SERVER_FSM`, бусад нь `FINANCE_SERVER_<СИСТЕМ>` (`TUREES`, `TUREESTEST`, `SUKH`, `SUKHTEST`, `POS`, `IRTS` г.м.).
- Данс, гүйлгээ, тулгалт Finance бааз дээр, хэрэглэгч, байгууллага, токен төв `zevfinance` бааз дээр.
- Унтраахад хандалт хаагдана, бааз устахгүй. Ижил регистртэй, ижил Finance баазтай бүртгэлүүд нэг санхүү хуваалцана.
- Эхний эзэмшигч: `node --env-file=.env scripts/add-owner.mjs cadminFinance user@example.com`
- `systemiinUdirdlaga/tokhirgoo/tokhirgoo.env`: `FINANCE_URL`, `FINANCE_PROVISION_KEY` (= `PROVISION_KEY`).

Finance баазыг Turees, AmarHome зэргийн `baaziinMedeelel`-д бүртгэж болохгүй: `tokenShalgakh` баазыг
`baiguullagiinId`-аар сонгодог тул үндсэн баазын оронд сонгогдож болзошгүй.
