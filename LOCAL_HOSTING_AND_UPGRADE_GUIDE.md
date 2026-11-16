# 🚀 Mainetti IT Asset & Operations Management System
## Windows Server IIS Reverse Proxy, Safety Backup & MS SQL Transition Guide

এই নির্দেশিকাটি ২-ধাপের নিরাপদ রূপান্তর পরিকল্পনার জন্য তৈরি:
- **ধাপ ১ (বর্তমান স্টেজ — Zero Risk):** বর্তমান কার্যকরী **Firebase** ডেটাবেজ অক্ষত রেখেই অ্যাপটি আপনার Windows Server-এ **Node.js + IIS Reverse Proxy** দিয়ে চালানো। এতে কোনো ডেটা হারানোর ভয় নেই।
- **ধাপ ২ (পরবর্তী স্টেজ — Full Local MS SQL):** ধাপ ১-এ IIS সফলভাবে চলার পর, সব API এবং ডেটাবেজকে আপনার নিজস্ব **MS SQL Server + Prisma**-তে রূপান্তর করা।

---

## 📑 সূচিপত্র
1. [ধাপ ০: সেফটি ব্যাকআপ ও রোলব্যাক গাইড (সবচেয়ে জরুরি)](#ধাপ-০-সেফটি-ব্যাকআপ-ও-রোলব্যাক-গাইড)
2. [ধাপ ১: Windows Server ও IIS Reverse Proxy সেটআপ](#ধাপ-১-windows-server-ও-iis-reverse-proxy-সেটআপ)
3. [গিটহাব থেকে কোড আপডেট করার নিয়ম](#গিটহাব-থেকে-কোড-আপডেট-করার-নিয়ম)
4. [ফায়ারবেস Google Login ডোমেইন নোট](#ফায়ারবেস-google-login-ডোমেইন-নোট)
5. [ধাপ ২ সম্পর্কে প্রস্তুতি (MS SQL Server রূপান্তর)](#ধাপ-২-সম্পর্কে-প্রস্তুতি-ms-sql-server-রূপান্তর)

---

## ধাপ ০: সেফটি ব্যাকআপ ও রোলব্যাক গাইড

কোনো বড় পরিবর্তন শুরু করার আগে এই ২টি ব্যাকআপ রেখে দিলে আপনি **যেকোনো সময় ১ মিনিটে পুরনো সিস্টেমে ফিরে যেতে পারবেন**:

### ১. GitHub-এ সেফটি ব্রাঞ্চ তৈরি (Firebase ভার্সনের ব্যাকআপ)
আপনার প্রজেক্ট ফোল্ডারে টার্মিনাল/PowerShell ওপেন করে নিচের কমান্ডগুলো দিন:
```bash
git checkout -b firebase-backup
git push -u origin firebase-backup
git checkout main
```
ভবিষ্যতে কখনো পুরনো সিস্টেমে ফিরতে চাইলে শুধু `git checkout firebase-backup` দিলেই সব আগের অবস্থায় চলে আসবে।

### ২. JSON ডেটা ব্যাকআপ ডাউনলোড
বর্তমান পোর্টাল থেকে সব ডেটার ব্যাকআপ নিয়ে রাখুন:
- অ্যাপের **Settings > Advanced / Backup** থেকে অথবা ব্রাউজারে `/api/database/export` ওপেন করে `mainetti_backup_YYYY-MM-DD.json` ফাইলটি সংরক্ষণ করুন।

---

## ধাপ ১: Windows Server ও IIS Reverse Proxy সেটআপ

> ⚠️ **গুরুত্বপূর্ণ:** Next.js App Router সাইট কখনো `iisnode` দিয়ে চালাবেন না। অফিসিয়াল ও সবচেয়ে স্থিতিশীল পদ্ধতি হলো **Node.js (PM2/Windows Service)** হিসেবে ব্যাকগ্রাউন্ডে `127.0.0.1:3000`-এ চালানো এবং **IIS + URL Rewrite + ARR** দিয়ে সেটি আপনার ডোমেইন বা সার্ভার IP-তে ফরোয়ার্ড করা।

### ১. প্রয়োজনীয় সফটওয়্যার ইনস্টল করুন (Windows Server-এ)
1. **Node.js v20 LTS**: [nodejs.org](https://nodejs.org/) থেকে ইনস্টল করুন।
2. **Git for Windows**: [git-scm.com](https://git-scm.com/) থেকে ইনস্টল করুন।
3. **PM2 (প্রসেস ম্যানেজার)** — Administrator PowerShell/CMD-তে রান করুন:
   ```cmd
   npm install -g pm2
   npm install -g pm2-windows-startup
   pm2-startup install
   ```
   *(এতে সার্ভার রিস্টার্ট হলেও অ্যাপ অটোমেটিক চালু হবে।)*
4. **IIS মডিউল ২টি ইনস্টল করুন** (Web Platform Installer বা Microsoft অফিসিয়াল ডাউনলোড থেকে):
   - **IIS URL Rewrite 2.1**
   - **Application Request Routing (ARR 3.0)**

### ২. IIS-এ Proxy এনাবল করুন (মাত্র ১ বার করতে হয়)
1. **IIS Manager** ওপেন করুন।
2. বাম পাশে সার্ভারের নামের উপর ক্লিক করুন (Site-এর উপর নয়, একদম উপরের Server নোডে)।
3. ডাবল ক্লিক করুন: **Application Request Routing Cache**।
4. ডান পাশের **Actions** প্যানেল থেকে **Server Proxy Settings...**-এ ক্লিক করুন।
5. **Enable proxy** বক্সে টিক দিন এবং **Apply** ক্লিক করুন।
6. *(ঐচ্ছিক কিন্তু রিকমেন্ডেড)*: যদি হোস্টনেম ঠিক রাখতে চান, PowerShell (Admin)-এ চালান:
   ```powershell
   & "$env:windir\system32\inetsrv\appcmd.exe" set config -section:system.webServer/proxy /preserveHostHeader:"True" /commit:apphost
   ```

### ৩. অ্যাপ বিল্ড ও স্টার্ট করুন
1. আপনার প্রজেক্ট ফোল্ডারে `.env.example` কপি করে `.env` ফাইল তৈরি করুন এবং প্রয়োজনীয় মান (যেমন `GEMINI_API_KEY`, `APP_URL`, `ISP_WEBHOOK_SECRET`) বসান।
2. প্রজেক্টের ভেতর থাকা `deploy\iis\start-app.bat` ফাইলটি **Run as Administrator** হিসেবে অথবা CMD থেকে চালান:
   ```cmd
   deploy\iis\start-app.bat
   ```
3. চেক করুন অ্যাপ চলছে কিনা: ব্রাউজারে সার্ভার থেকেই খুলুন `http://127.0.0.1:3000`।

### ৪. IIS Site তৈরি ও `web.config` যুক্ত করা
1. IIS-এর জন্য একটি খালি ফোল্ডার তৈরি করুন (যেমন `C:\inetpub\mainetti-proxy`)।
2. প্রজেক্টের `deploy\iis\web.config` ফাইলটি কপি করে `C:\inetpub\mainetti-proxy\web.config` হিসেবে রাখুন।
3. **IIS Manager > Sites > Add Website**:
   - **Site name**: `Mainetti-ITAM`
   - **Physical path**: `C:\inetpub\mainetti-proxy`
   - **Binding**: আপনার কোম্পানির ইন্টারনাল IP / Hostname (যেমন `itam.mainettibd.local` বা সার্ভার IP), পোর্ট `80` (বা SSL সার্টিফিকেট থাকলে `443`)।
4. এবার অফিসের যেকোনো কম্পিউটার থেকে ব্রাউজারে আপনার IIS ডোমেইন বা সার্ভার IP ভিজিট করলেই পোর্টাল ওপেন হবে!

### ৫. Windows Firewall নোট
- বাইরের নেটওয়ার্ক থেকে `3000` পোর্ট সরাসরি খোলার দরকার নেই; শুধু IIS-এর পোর্ট `80` / `443` খোলা রাখলেই হবে।

---

## গিটহাব থেকে কোড আপডেট করার নিয়ম

ভবিষ্যতে নতুন ফিচার বা আপডেট নেওয়ার জন্য:
1. আপনার ডেভেলপমেন্ট মেশিন থেকে GitHub-এ কোড `push` করুন।
2. Windows Server-এ প্রজেক্ট ফোল্ডারে গিয়ে `deploy\iis\update-from-git.bat` চালান।

এই স্ক্রিপ্টটি স্বয়ংক্রিয়ভাবে:
- `git pull origin main` করবে,
- নতুন প্যাকেজ থাকলে `npm install` করবে,
- `npm run build` দিয়ে প্রোডাকশন বিল্ড করবে,
- এবং সবশেষে `pm2 restart mainetti-itam` করবে।

*(বিল্ড ফেল করলে পুরনো চলমান অ্যাপ বন্ধ হবে না—তাই ডাউনটাইম ছাড়াই নিরাপদে আপডেট করা যায়।)*

---

## ফায়ারবেস Google Login ডোমেইন নোট

- **Username / Password + 2FA লগইন** IIS-এর যেকোনো IP বা ডোমেইনে সাথে সাথেই কাজ করবে।
- আপনি যদি **Sign In with Google** বাটনও IIS ডোমেইন থেকে ব্যবহার করতে চান, তাহলে:
  - Firebase Console → **Authentication** → **Settings** → **Authorized domains**-এ গিয়ে আপনার IIS ডোমেইন/হোস্টনেমটি যোগ করে দিন (যেমন `itam.mainettibd.com`)।

---

## ধাপ ২ সম্পর্কে প্রস্তুতি (MS SQL Server রূপান্তর)

ধাপ ১-এ IIS Reverse Proxy দিয়ে আপনার অ্যাপটি সুন্দরভাবে চালু হয়ে গেলে এবং আপনি `firebase-backup` ব্রাঞ্চ ও JSON ব্যাকআপ রেখে দিলে, আমরা **ধাপ ২** শুরু করব:
- `prisma/schema.prisma`-কে `sqlserver` প্রোভাইডারে রূপান্তর,
- সব পেজ ও API রুট Firebase থেকে সরিয়ে Prisma + MS SQL Server-এ যুক্ত করা,
- এবং JSON ব্যাকআপ থেকে পুরনো ডেটা MS SQL-এ ইম্পোর্ট করার মাইগ্রেশন স্ক্রিপ্ট তৈরি।

*(দ্রষ্টব্য: এই মুহূর্তে অ্যাপের মূল ডেটাবেজ এখনো **Firebase Firestore**; শুধু `npx prisma db push` দিলে এখনো অ্যাপ MS SQL-এ চলবে না যতক্ষণ না ধাপ ২ সম্পন্ন করা হয়।)*
