# Pretty Bake Coffee Account

A responsive React + Firebase app for monthly coffee takeaway bookkeeping. It supports daily item sales, per-item ingredient cost, Cash/KPay/Other payment labels, expenses, menu defaults, and monthly summaries. The same account syncs across iPhone and computer.

## 1. Requirements
- Node.js 20 or newer
- A Firebase project
- A Firebase Web App configuration

## 2. Firebase setup
1. Open https://console.firebase.google.com/ and create a project.
2. In Project settings, add a **Web app** and copy its config values.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. In **Firestore Database**, create a database (production mode is fine).
5. Open Firestore **Rules**, paste the contents of `firestore.rules`, and publish.

## 3. Run locally
```bash
npm install
cp .env.example .env
```
Edit `.env` and replace every placeholder with the values from your Firebase Web App config. Then:
```bash
npm run dev
```
Open the local URL shown by Vite.

## 4. Sync across devices
Create an account in the app using email/password. Sign in with the **same email and password** on the iPhone and computer. Records are stored in Firestore and update live across devices.

## 5. Deploy
Build with `npm run build`. Deploy the `dist` folder to Firebase Hosting, Vercel, or another static host. For Firebase Hosting:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
npm run build
firebase deploy
```
Choose `dist` as the public directory and configure it as a single-page app.

## Bookkeeping notes
- Each sale stores quantity, selling price, ingredient cost per item, total sales, and ingredient-cost total.
- **Gross profit** = Sales − ingredient cost.
- **Net profit** = Gross profit − other expenses.
- Enter ingredient cost per drink when you have calculated recipe cost. Menu values are starter defaults and can be changed for each sale.
- This starter app does not yet track inventory, supplier payables, refunds, payroll, or cash withdrawals. Back up/export functionality can be added separately.
