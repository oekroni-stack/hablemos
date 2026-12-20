# מערכת ללימוד ספרדית

- האפיון המלא ב־ docs/SPEC.md. לקרוא אותו לפני כל שלב.
- כל טקסט ממשק בעברית, RTL. כל טקסט ספרדי עטוף ב־ <Es>.
- תוכן לימודי רק ב־ content/*.json, אף פעם לא מקודד בקומפוננטות.
- הניב: ספרדית לטינו-אמריקאית ניטרלית (ustedes, seseo, carro/celular).
- מפתחות API רק ב־ Supabase Edge Functions secrets, לעולם לא בקוד הלקוח.
- לפני כל push: npm run validate-content && npm run lint && npm run test && npm run build (או בקיצור npm run check).
- שינוי סכמה רק דרך מיגרציה חדשה ב־ supabase/migrations.
- כל טבלה חדשה צריכה grant מפורש באותה מיגרציה (anon, authenticated, service_role). פרויקט ה־Supabase לא נותן הרשאות לבד, ובלי grant כל בקשה מהאפליקציה נכשלת (QA PERM-12).

## מבנה ופקודות

- `npm run dev`: שרת פיתוח. בלי `.env.local` האפליקציה עולה בלי כניסה, כדי שאפשר לעבוד על הממשק.
- `npm run test`: שני פרויקטים של Vitest. `app` (jsdom) לקוד ב־src, ו־`db` שמריץ את כל המיגרציות על PGlite עם סטאב של סכמת auth ובודק RLS (`supabase/tests/rls.test.ts`). כל מיגרציה חדשה עם טבלת לומד צריכה להיכנס לבדיקה הזאת.
- `@/` מצביע ל־ src. קומפוננטות shadcn/ui ב־ src/components/ui (ההגדרות ב־ components.json).
- פריסה: Cloudflare Workers, נכסים סטטיים בלבד (`wrangler.jsonc`), עם ניתוב SPA.
- TypeScript נעול על 6.0, כי typescript-eslint עוד לא תומך ב־7.
