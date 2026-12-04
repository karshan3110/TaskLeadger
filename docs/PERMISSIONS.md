# Role & Permission Matrix

Every protected operation verifies:
1. Authenticated session (`userId`, `sessionVersion` matches DB)
2. Active account (`User.isActive === true`)
3. Organization membership (`resource.organizationId === actor.organizationId`)
4. Role permission
5. Team authorization (for `MANAGER` and `EMPLOYEE` scoped resources)
6. Resource ownership / assignment

## Matrix (Release 1)

| Capability | ADMIN | MANAGER | EMPLOYEE |
| :--- | :---: | :---: | :---: |
| Manage org settings & credit policies | Yes | No | No |
| Create / deactivate user accounts | Yes | No | No |
| Create departments & teams | Yes | No | No |
| Assign managers & employees to teams | Yes | Authorized teams (view) | No |
| Create projects | Yes | Authorized teams | No |
| Create & assign tasks | Org-wide (view) | Authorized teams | No |
| Accept / start / block / submit tasks | No | No | Assigned tasks only |
| Review & approve / request rework | Audit/override | Authorized team tasks | No (self-approval blocked) |
| View personal credit wallet | Yes (if applicable) | Yes (if applicable) | Own wallet only |
| View org credit liabilities & audit logs | Yes | No | No |
| Modify wallet balances directly | **Never** | **Never** | **Never** |
