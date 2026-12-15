# דף החנות ב-App Store: טקסט מוכן להדבקה

הטקסט הזה נמצא גם ב-`fastlane/metadata`, והצילומים ב-`fastlane/screenshots`. כדי להעלות אותם: Actions ← iOS release ← Run workflow ← `metadata`. זה מחליף את מה שיש ב-App Store Connect לגרסה, לא מעלה build ולא מגיש לבדיקה.
ה-lane `release` לא נוגע בטקסט (`skip_metadata: true`). מי שמשנה טקסט כאן צריך לשנות גם ב-`fastlane/metadata`.

המגבלות של Apple: שם 30 תווים, כותרת משנה 30, טקסט קידום 170, מילות מפתח 100 (מופרדות בפסיק, בלי רווחים), תיאור 4000.

---

## English (U.S.)

**Name:** CodeCraft: Learn to Code

**Subtitle:** Program robots, build a world

**Promotional text:**
Write real programs with tap-to-build blocks, watch your robots bring a living world to life, and discover you've been writing Python all along.

**Keywords:**
coding,programming,kids,python,robots,learn,algorithms,loops,stem,code,logic,blocks,games,education

**Description:**
CodeCraft is an open world that runs on your code.

You start with one small robot in a big, living world. You never steer it. You program it, with blocks you build by tapping: move, turn, chop, mine, build, sell. Press play and watch your program come alive.

LEARN BY DOING, NOT BY LESSONS
• Loops, if/else, variables, routines and recursion unlock as you play, when you need them.
• Every block program is shown live as real Python, so kids see they've been writing code all along.
• Algorithm challenges run your program on several inputs, including a hidden one, so a memorised path won't pass. Only a real algorithm does.

A WORLD THAT KEEPS GOING
• Trees regrow, rocks respawn, animals wander.
• Every robot runs its own program at the same time. Build a fleet and chain them into supply lines.
• Come back later to a "while you were away" report.

NO LEVELS, JUST NEW POWERS
• Earn coins, buy robots and upgrades, build bridges to new lands.
• Build Projects: blueprint challenges with a tight block budget that rewards nested loops.
• Make your own challenges and send them to a friend as a link.

MADE FOR KIDS AND PARENTS
• Works fully offline. No account needed.
• No ads, no tracking, no in-app purchases.
• Accounts are optional and offered only from age 13.
• Full Hebrew and English.

**Support URL:** https://github.com/tomeryul/CodeCraft/issues
**Privacy Policy URL:** https://tomeryul.github.io/CodeCraft/privacy.html

---

## עברית

**Name:** CodeCraft: לומדים לתכנת

**Subtitle:** מתכנתים רובוטים, בונים עולם

**Promotional text:**
כותבים תוכניות אמיתיות עם בלוקים בהקשה, רואים את הרובוטים מחיים עולם שלם, ומגלים שכל הזמן כתבתם Python.

**Keywords:**
תכנות,ילדים,פייתון,רובוטים,קוד,לולאות,אלגוריתמים,משחק

(מילות המפתח מוגבלות ל-100 בתים, ובעברית כל אות היא שני בתים.)

**Description:**
CodeCraft הוא עולם פתוח שרץ על הקוד שלכם.

מתחילים עם רובוט קטן אחד בעולם גדול וחי. לא מזיזים אותו ביד, מתכנתים אותו: בלוקים שבונים בהקשה, כמו זוז, פנה, כרות, חצוב, בנה, מכור. לוחצים על הפעלה ורואים את התוכנית קמה לחיים.

לומדים מתוך משחק, לא משיעורים
• לולאות, תנאים, משתנים, שגרות ורקורסיה נפתחים תוך כדי משחק, בדיוק כשצריך אותם.
• כל תוכנית בלוקים מוצגת בזמן אמת כ-Python אמיתי, כך שרואים שכל הזמן כתבתם קוד.
• אתגרי האלגוריתמים מריצים את התוכנית על כמה קלטים, כולל אחד נסתר, אז מסלול שנשמר בעל פה לא יעבור. רק אלגוריתם אמיתי עובר.

עולם שממשיך לחיות
• עצים צומחים מחדש, סלעים חוזרים, חיות מסתובבות.
• כל רובוט מריץ תוכנית משלו במקביל. בונים צי ומחברים אותו לשרשרת אספקה.
• כשחוזרים, מחכה דוח של מה שקרה בזמן שלא הייתם.

בלי שלבים, רק כוחות חדשים
• מרוויחים מטבעות, קונים רובוטים ושדרוגים, בונים גשרים לארצות חדשות.
• פרויקטי בנייה: אתגרי שרטוט עם תקציב בלוקים צמוד שמתגמל לולאות מקוננות.
• יוצרים אתגרים משלכם ושולחים אותם לחבר בקישור.

בנוי לילדים ולהורים
• עובד במלואו בלי אינטרנט. לא צריך חשבון.
• בלי פרסומות, בלי מעקב, בלי רכישות בתוך האפליקציה.
• חשבון הוא אופציונלי ומוצע רק מגיל 13.
• עברית ואנגלית מלאות.

**Support URL:** https://github.com/tomeryul/CodeCraft/issues
**Privacy Policy URL:** https://tomeryul.github.io/CodeCraft/privacy.html

---

## App Privacy (השאלון ב-App Store Connect)

לפי `privacy.html` והקוד:

| סוג נתון | נאסף? | מקושר לזהות? | למעקב? | מטרה |
|---|---|---|---|---|
| Identifiers ← User ID (שם המשתמש) | כן, רק למי שפותח חשבון | כן | לא | App Functionality |
| User Content ← Gameplay Content | כן (שמירה בענן ואתגרים שמתפרסמים) | כן | לא | App Functionality |
| User Content ← Other (כינוי) | כן | כן | לא | App Functionality |
| כל השאר (מיקום, מזהה מכשיר, אנליטיקה, קריסות, פרסום) | לא | | | |

"Do you or your third-party partners use data for tracking?" ← **No**.

מאז v250 נרשמים עם שם משתמש וסיסמה, בלי אימייל, ולכן **Contact Info ← Email Address כבר לא נאסף** ושם המשתמש נכנס תחת User ID. חשבונות ישנים שנפתחו עם אימייל עדיין מתחברים איתו, אבל אף חשבון חדש לא נותן אימייל. אין איפוס סיסמה, כי אין לאן לשלוח אותו. אותם שלושה סוגי נתונים כתובים גם ב-`ios/App/App/PrivacyInfo.xcprivacy`, ומי שמשנה כאן משנה גם שם.

## Age Rating

- אין אלימות, תוכן מיני, הימורים או רכישות.
- **User-Generated Content: Yes**, כי אתגרים שמתפרסמים גלויים לכולם. Apple דורשת במקרה כזה דיווח וחסימה, ושניהם קיימים במשחק (חמש סיבות דיווח, הסתרת שחקן).
- **Unrestricted Web Access: No.**

## צילומי מסך

- אייפון 6.9": ‏1320×2868
- אייפד 13": ‏2064×2752

מספיקים 3 לכל גודל. רעיון לסדר: עולם עם צי רובוטים ← עורך הבלוקים ← תצוגת ה-Python ← אתגר אלגוריתם עם גרף הצעדים.
