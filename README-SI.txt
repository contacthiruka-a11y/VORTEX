VORTEX GLASS STORE v2

Run කිරීම:
1. ZIP Extract කරන්න.
2. VORTEX-GLASS-STORE folder එකේ address bar එකට cmd type කර Enter.
3. npm install
4. npm start
5. http://localhost:3000 open කරන්න.
6. Admin: http://localhost:3000/admin.html

Default admin password: change-this-password
පළමුවෙන්ම server.js තුළ ADMIN_PASSWORD වෙනස් කරන්න හෝ Windows CMD එකේ set ADMIN_PASSWORD=ඔයාගේමPassword කර පසුව npm start කරන්න.

Admin:
- Products add/edit/delete සහ photos upload (image files 5MB දක්වා, 8ක් දක්වා)
- Shipping charge, free-shipping threshold, WhatsApp number
- Promo codes
- Order status tracking
- Review approval, customer messages

සීමාවන්:
- මෙය local starter version එකකි; public production launch කිරීමට පෙර secure customer authentication, database, HTTPS, backups, rate limiting, privacy/terms, payment gateway සහ verified review ownership එක් කළ යුතුය.
- Orders JSON file එකේ තබයි. Hosting restart/backup සහ concurrent use සඳහා production database එකකට migrate කරන්න.
- WhatsApp order message යැවීමට Admin Settings තුළ country code සමඟ WhatsApp number ඇතුළත් කරන්න. Customerට WhatsApp open කර message එක send කරන්න සිදුවේ.
- Customer review moderation සඳහා Admin approve කළ පසු පමණක් public display කරන්න; public review form/product detail integration is a starter extension.


Customer accounts (updated version): Customer can use Account > Sign up to create an account with name, email and password (minimum 8 characters), then Sign in later. Orders placed while signed in are shown under Account > My orders. Passwords are stored as salted hashes. This is still a starter project; before public launch add HTTPS, stronger rate limiting, secure persistent sessions and production database backups.


අලුත් Product features:
- Product card එක click කළාම product details drawer එක open වේ.
- Product photos, description, stock, rating සහ approved customer reviews පෙන්වයි.
- Customerට 1-5 star review එකක් submit කළ හැක; Admin approve කළ පසු public වේ.
- Admin product form හි Old price එක current price ට වඩා වැඩි නම් current price එක offer price ලෙසත් old price එක strike-through ලෙසත් discount % සමඟ පෙන්වයි.

Google / Facebook / Apple sign-in:
- Sign-in buttons UI එක ඇතුළත් කර ඇත, නමුත් provider OAuth තවම සක්‍රීය කර නැත. එය සක්‍රීය කිරීමට VORTEX owner විසින් Google Cloud, Meta for Developers සහ Apple Developer තුළ app/service IDs, redirect URLs සහ secret/key ලබාගෙන secure server-side OAuth verification configure කළ යුතුය. ඒ credentials නැතිව සැබෑ social login එකක් සාර්ථකව ක්‍රියාත්මක කළ නොහැක. දැනට Email/Password Sign up සහ Sign in භාවිතා කරන්න.
