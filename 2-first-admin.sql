-- أول حساب للإدارة.
-- قبل هذا الملف: من Authentication > Users > Add user > Create new user
--   البريد:  admin@wisamsmart.internal     وكلمة مرور قوية من اختيارك، وفعّل Auto Confirm User.
-- ثم شغّل هذا الملف. بعدها تدخل النظام باسم المستخدم: admin
insert into public.profiles(id,username,full_name,role)
select id,'admin','الإدارة','admin' from auth.users where email='admin@wisamsmart.internal'
on conflict(id) do update set role='admin', active=true;
select case when exists(select 1 from public.profiles where role='admin') then 'تم. ادخل باسم المستخدم admin' else 'لم أجد المستخدم admin@wisamsmart.internal. أنشئه أولًا ثم أعد التشغيل' end as "النتيجة";
