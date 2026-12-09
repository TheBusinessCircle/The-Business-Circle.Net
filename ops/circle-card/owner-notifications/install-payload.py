"""Apply to an isolated copy of the live Circle Card source, never the running release."""
import shutil
import sys
from pathlib import Path
root = Path(sys.argv[1]).resolve()
if not root.name.startswith("circle-card-notifications-stage-"):
    raise SystemExit("Refusing to patch anything but a dedicated staging copy")

def patch(path, changes):
    target = root / path
    data = target.read_text(encoding="utf-8")
    for old, new in changes:
        if new in data:
            continue
        if data.count(old) != 1:
            raise SystemExit("Unrecognised source in " + path)
        data = data.replace(old, new, 1)
    target.write_text(data, encoding="utf-8")

patch("src/app/(member)/app/owner/layout.tsx", [
    ('import type { ReactNode } from "react";','import type { ReactNode } from "react";\nimport { canSendOwnerNotifications } from "@/server/circle-card/owner-notification-campaign.service";'),
    ("  if (!members && !payments) notFound();", "  const notifications = await canSendOwnerNotifications(session.user.id);\n  if (!members && !payments && !notifications) notFound();"),
    ("<OwnerNavigation members=", "<OwnerNavigation notifications={notifications} members=")
])
patch("src/components/circle-card/owner/owner-navigation.tsx", [
    ("{ members, payments, manageAccess }: { members: boolean; payments: boolean; manageAccess: boolean }", "{ members, payments, manageAccess, notifications }: { members: boolean; payments: boolean; manageAccess: boolean; notifications?: boolean }"),
    ("    ...(manageAccess ?", '    ...(notifications ? [["/app/owner/notifications", "Notifications"]] : []),\n    ...(manageAccess ?')
])
patch("src/lib/circle-card/notifications.ts", [
    ('    if (entityType === "SPIN_CONNECTION") return "New connection";','    if (entityType === "OWNER_CARD_PERSONALISATION_V1") return "Circle Card";\n    if (entityType === "SPIN_CONNECTION") return "New connection";'),
    ('  if (value === "SYSTEM") {\n    if (entityType === "SPIN_CONNECTION") {', '  if (value === "SYSTEM") {\n    if (entityType === "OWNER_CARD_PERSONALISATION_V1") return entityId && /^[a-z0-9]{1,120}$/i.test(entityId) ? "/app/edit?cardId="+encodeURIComponent(entityId) : "/app/edit";\n    if (entityType === "SPIN_CONNECTION") {')
])
patch("src/components/circle-card/circle-card-notification-orb.tsx", [
    ('{canConnectBack ? "View card & connect back" : "Open"}','{notification.entityType === "OWNER_CARD_PERSONALISATION_V1" ? "Edit your card" : canConnectBack ? "View card & connect back" : "Open"}')
])
payload = Path(__file__).parent / "payload"
for file in sorted(payload.rglob("*")):
    if file.is_file():
        target = root / file.relative_to(payload)
        if not target.resolve().is_relative_to(root):
            raise SystemExit("Payload file escapes the candidate release")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(file, target)
