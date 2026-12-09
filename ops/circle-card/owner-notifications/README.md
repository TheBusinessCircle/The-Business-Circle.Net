# Circle Card owner notification preview

Adds a private Notifications page to the owner controls. The first campaign sends one in-app reminder per eligible member, with a direct card editor link. Verified and non-suspended members whose main published card is missing an image/logo or bio qualify. Drafts, archived cards, already-notified members and operator accounts are excluded. No email or push; recipient details are not displayed.

Existing owner controls remain unchanged. An explicitly configured existing verified member ID can be granted messaging-only access via the server-side CIRCLE_CARD_NOTIFICATION_OPERATORS environment setting. That setting is empty by default and does not grant any other role or permissions. Do not put IDs, credentials or production configuration into Git. Login still uses the existing Circle Card sign-in.

Deployment uses the live Circle Card source copy because it has release-specific changes not on main. The payload installer patches only an isolated staging copy, and fails if it does not recognise the expected files. No installer action deploys the app, enables a new account or sends a notification.
