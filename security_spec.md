# Security Specification: AI Chatbot Application

## 1. Data Invariants
- **Identity Invariant**: Users can never read, search, or write profile records belonging to other users.
- **Relational Invariant**: Conversations must always belong to the authenticated owner. A user cannot create a conversation with a `userId` other than `request.auth.uid`.
- **Relational Integrity for Messages**: Messages inside `/conversations/{conversationId}/messages/{messageId}` can only be created or modified if the authenticated user is the verified owner of the parent `/conversations/{conversationId}` container.
- **Shared Access Exception**: If a conversation has `isShared == true`, any visitor (even unauthenticated) can read (perform a `get`) the conversation and list `/get` the message subcollection. However, only the owner can list all their conversations, and only the owner can write to the conversation or create/delete messages.
- **Shadow and Immutable Protections**: Users cannot modify `createdAt` or `userId` properties once established. Custom premium plan status fields or role controls must be validated using transaction safety.

---

## 2. The "Dirty Dozen" Threat Payloads
Here are the 12 specific JSON payloads representing malicious actions that our `firestore.rules` must reject with `PERMISSION_DENIED`.

| ID | Attack Vector | Target Path | Payload / Context | Expected Result |
|---|---|---|---|---|
| 1 | Identity Spoofing (Registering other UID) | `/users/victim_123` | `auth.uid = "attacker_456"`, Payload: `{ "uid": "victim_123", "email": "victim@gmail.com" }` | `PERMISSION_DENIED` |
| 2 | Privilege Escalation (Self-assign Premium) | `/users/attacker_456` | `auth.uid = "attacker_456"`, Payload (Update): `{ "isPremium": true }` | `PERMISSION_DENIED` (Unless bypassed by mock server checkout state) |
| 3 | Conversation Theft (Creating chat for victim) | `/conversations/chat_abc` | `auth.uid = "attacker_456"`, Payload: `{ "userId": "victim_123", "title": "My Stealed Chat" }` | `PERMISSION_DENIED` |
| 4 | Orphaned Message (Message in victim chat) | `/conversations/victim_chat/messages/msg_999` | `auth.uid = "attacker_111"`, Payload: `{ "conversationId": "victim_chat", "ownerId": "attacker_111", "role": "user", "content": "hello" }` | `PERMISSION_DENIED` |
| 5 | Cross-User Chat Update | `/conversations/victim_chat` | `auth.uid = "attacker_111"`, Payload (Update): `{ "title": "Hacked" }` | `PERMISSION_DENIED` |
| 6 | Bulk-Querying Private Conversations | `/conversations` (List Query) | `auth.uid = "attacker_111"` querying for conversations where `userId == "victim_123"` | `PERMISSION_DENIED` |
| 7 | Path Injection (Resource Poisoning) | `/conversations/very_long_junk_id_1024_bytes_abc...` | `auth.uid = "attacker_111"`, Create request with over-sized string ID format | `PERMISSION_DENIED` |
| 8 | Payload Value Poisoning (Message size blow-up) | `/conversations/my_chat/messages/msg_123` | `auth.uid = "my_uid"`, Payload: `{ "content": "A" * 200000 }` (Over-sized string > 100KB) | `PERMISSION_DENIED` |
| 9 | State Shortcutting (Updating read-only fields) | `/conversations/my_chat` | `auth.uid = "my_uid"`, Update `createdAt` after creation | `PERMISSION_DENIED` |
| 10 | Unauthenticated Threat (Get private chat) | `/conversations/my_chat` | `auth.uid = null` (Anon), Request: Get private chat (`isShared != true`) | `PERMISSION_DENIED` |
| 11 | Unauthenticated Message Injection | `/conversations/shared_chat_123/messages/msg_777` | `auth.uid = null` (Anon), Payload: `{ "content": "spam spam" }` | `PERMISSION_DENIED` |
| 12 | Shadow Update (Ghost Field Injection) | `/conversations/my_chat` | `auth.uid = "my_uid"`, Payload (Update): `{ "title": "New Title", "ghostField": "malicious_data" }` | `PERMISSION_DENIED` |

---

## 3. Test Configuration (Security Rule Draft)
The following security principles are explicitly implemented in the firestore rules to guarantee that all of the above tests pass securely.
