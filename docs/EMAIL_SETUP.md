# Password reset email

Accounts created in Admin → Team are stored in PostgreSQL immediately. Their owners can log in using the email and password selected during creation. Reset requests start at `/admin/forgot-password/`; the email links to `/admin/reset-password/`. Help for forgotten email addresses is at `/admin/recover-account/`. Account emails are not exposed through a public lookup.

## Gmail sender

Gmail recipients can receive mail from any working SMTP provider. To send from a Gmail account, enable Google 2-Step Verification and create a Google App Password. Use the app password, not your normal Gmail password. [Google's instructions](https://support.google.com/mail/answer/185833?hl=en).

Add these actual values to the ignored `.env.local` file (or production environment variables):

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=YOUR_SENDER@gmail.com
SMTP_PASSWORD=YOUR_GOOGLE_APP_PASSWORD
SMTP_FROM=Demavio <YOUR_SENDER@gmail.com>
PUBLIC_ORIGIN=http://127.0.0.1:3001
```

Use your public HTTPS site origin after deployment so recipients can open the link on another device. A localhost link only works on the machine running this site. Never publish SMTP credentials or send them in chat.

Run `npm run email:check` to test the SMTP connection and authentication without sending a message. Restart the app after changing its environment. Then request a reset for an account you own and check Inbox and Spam. Successful SMTP acceptance is not proof of inbox placement.

## Flow and verification

The message includes a reset button and a text alternative. Tokens expire after 15 minutes, are single-use, and only their hashes are stored. Resetting revokes existing sessions. The old password stops working; the new password works on the login page. Unknown accounts receive the same public response as registered accounts.

The automated tests capture email in memory to verify creation, login, email generation, reset, and new-password login without sending mail. Actual Gmail delivery requires real SMTP credentials and a live delivery check. A provider failure logs `password_reset_delivery_failed` without including addresses or reset tokens; the unusable token is deleted.
