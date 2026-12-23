# Setup and deployment
1. Create a Supabase project and run site/schema.sql once.
2. Turn off public sign-ups.
3. Put the Project URL and anon key in site/config.js (this replaces an .env file). Never use service_role.
4. Upload the site folder to Netlify or Vercel.
5. Set that address as Site URL and Redirect URL in Supabase Authentication.
6. Invite yourself under Authentication > Users, then run:
   `update profiles set role='admin', full_name='Your Name' where email='you@example.com';`
7. Invite members the same way and set their names.
