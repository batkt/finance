import User from "./User.js";
import Organization from "./Organization.js";
import Ledger from "./Ledger.js";
import Account from "./Account.js";
import Transaction from "./Transaction.js";
import IntegrationToken from "./IntegrationToken.js";
import Reconciliation from "./Reconciliation.js";
import Source from "./Source.js";
import AuditLog from "./AuditLog.js";
import LoginCode from "./LoginCode.js";

/** Санхүүгийн өгөгдөл: байгууллагын өөрийн Finance бааз дээр */
export const tenantModels = (conn) => ({
  Account: Account(conn),
  Transaction: Transaction(conn),
  Reconciliation: Reconciliation(conn),
});

/** Төв бааз. Тусдаа баазгүй (хувийн г.м.) байгууллагын санхүү мөн энд байна */
export default (conn) => ({
  User: User(conn),
  Organization: Organization(conn),
  Ledger: Ledger(conn),
  IntegrationToken: IntegrationToken(conn),
  Source: Source(conn),
  AuditLog: AuditLog(conn),
  LoginCode: LoginCode(conn),
  ...tenantModels(conn),
});
