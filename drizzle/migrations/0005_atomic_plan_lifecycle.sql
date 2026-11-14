CREATE UNIQUE INDEX plans_one_queued_per_user ON public.plans(user_id) WHERE status = 'queued';
CREATE OR REPLACE FUNCTION public.activate_queued_plan(_user_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE p public.plans; tz text; today date; starts date;
BEGIN
 IF current_user NOT IN ('service_role','postgres') AND (_user_id IS DISTINCT FROM auth.uid() OR NOT public.is_invited()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 IF EXISTS(SELECT 1 FROM public.plans WHERE user_id=_user_id AND status='active') THEN RETURN NULL; END IF;
 SELECT * INTO p FROM public.plans WHERE user_id=_user_id AND status='queued' FOR UPDATE;
 IF p.id IS NULL THEN RETURN NULL; END IF;
 SELECT timezone INTO tz FROM public.settings WHERE user_id=_user_id;
 IF NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=tz) THEN tz:='UTC'; END IF;
 today := (now() AT TIME ZONE coalesce(tz,'UTC'))::date;
 starts := today + ((8-extract(isodow FROM today)::int)%7);
 UPDATE public.plans SET status='active',start_date=starts,end_date=starts+27 WHERE id=p.id AND user_id=_user_id;
 RETURN jsonb_build_object('id',p.id,'topic',p.topic,'start_date',starts);
END $$;
REVOKE EXECUTE ON FUNCTION public.activate_queued_plan(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.activate_queued_plan(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.plan_lifecycle(_user_id uuid, _action text, _args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE p public.plans; cur public.plans; new_id uuid; week_id uuid; w jsonb; b jsonb; pos int:=0; day_no int; starts date; mode text; next_plan jsonb;
BEGIN
 IF current_user NOT IN ('service_role','postgres') AND (_user_id IS DISTINCT FROM auth.uid() OR NOT public.is_invited()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 SELECT * INTO cur FROM public.plans WHERE user_id=_user_id AND status='active' FOR UPDATE;
 IF _action='create' THEN
  mode:=coalesce(_args->>'mode','activate');
  IF mode NOT IN ('activate','queue') THEN RAISE EXCEPTION 'Invalid mode'; END IF;
  IF mode='queue' THEN
   SELECT * INTO p FROM public.plans WHERE user_id=_user_id AND status='queued' FOR UPDATE;
   IF p.id IS NOT NULL AND NOT coalesce((_args->>'replace_queued')::boolean,false) THEN RAISE EXCEPTION 'A queued plan already exists. Confirm replacement and use replace_queued: true.'; END IF;
   IF p.id IS NOT NULL THEN DELETE FROM public.plans WHERE id=p.id AND user_id=_user_id; END IF;
  ELSE
   IF cur.id IS NOT NULL AND NOT coalesce((_args->>'replace_active')::boolean,false) THEN RAISE EXCEPTION 'An active plan already exists. Queue the new plan or confirm replace_active: true.'; END IF;
   IF coalesce(_args->>'current_action','abandon') NOT IN ('abandon','pause') THEN RAISE EXCEPTION 'Invalid current_action'; END IF;
   IF cur.id IS NOT NULL THEN UPDATE public.plans SET status=CASE WHEN _args->>'current_action'='pause' THEN 'paused'::public.plan_status ELSE 'abandoned'::public.plan_status END WHERE id=cur.id AND user_id=_user_id; END IF;
  END IF;
  starts:=(_args->>'start_date')::date;
  INSERT INTO public.plans(user_id,topic,goal,language,status,research_window_months,start_date,end_date) VALUES(_user_id,_args->>'topic',_args->>'goal',_args->>'language',CASE WHEN mode='queue' THEN 'queued'::public.plan_status ELSE 'active'::public.plan_status END,(_args->>'research_window_months')::int,starts,starts+27) RETURNING id INTO new_id;
  FOR w IN SELECT value FROM jsonb_array_elements(_args->'weeks') ORDER BY (value->>'number')::int LOOP
   INSERT INTO public.weeks(plan_id,number,title,goal) VALUES(new_id,(w->>'number')::int,w->>'title',w->>'goal') RETURNING id INTO week_id;
   day_no:=0;
   FOR b IN SELECT value FROM jsonb_array_elements(w->'bits') LOOP
    pos:=pos+1; day_no:=day_no+1;
    INSERT INTO public.bits(plan_id,week_id,position,day_label,type,practice_format,title,objective,research_window_months) VALUES(new_id,week_id,pos,format('Week %s · Day %s',w->>'number',day_no),(b->>'type')::public.bit_type,(b->>'practice_format')::public.practice_format,b->>'title',b->>'objective',(b->>'research_window_months')::int);
   END LOOP;
  END LOOP;
  next_plan:=public.activate_queued_plan(_user_id);
  RETURN jsonb_build_object('plan_id',new_id,'next_plan',next_plan);
 ELSIF _action='cancel_queue' THEN
  DELETE FROM public.plans WHERE user_id=_user_id AND status='queued';
 ELSIF _action='delete_demo' THEN
  DELETE FROM public.plans WHERE user_id=_user_id AND is_demo=true;
 ELSE
  IF _args->>'plan_id' IS NULL THEN p:=cur; ELSE SELECT * INTO p FROM public.plans WHERE user_id=_user_id AND id=(_args->>'plan_id')::uuid FOR UPDATE; END IF;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Plan not found.'; END IF;
  IF _action='resume' THEN
   IF p.status NOT IN ('paused','abandoned') THEN RAISE EXCEPTION 'Only paused or abandoned plans can be resumed.'; END IF;
   IF cur.id IS NOT NULL AND NOT coalesce((_args->>'pause_current')::boolean,false) THEN RAISE EXCEPTION 'An active plan already exists. Confirm pause_current: true to pause it first.'; END IF;
   IF cur.id IS NOT NULL THEN UPDATE public.plans SET status='paused' WHERE id=cur.id AND user_id=_user_id; END IF;
   UPDATE public.plans SET status='active' WHERE id=p.id AND user_id=_user_id;
  ELSIF _action='pause' THEN
   IF p.status!='active' THEN RAISE EXCEPTION 'Only an active plan can be paused.'; END IF;
   UPDATE public.plans SET status='paused' WHERE id=p.id AND user_id=_user_id;
  ELSIF _action='abandon' THEN
   IF p.status NOT IN ('active','paused') THEN RAISE EXCEPTION 'Only active or paused plans can be abandoned.'; END IF;
   UPDATE public.plans SET status='abandoned' WHERE id=p.id AND user_id=_user_id;
  ELSIF _action='final_review' THEN
   UPDATE public.plans SET status='completed',final_review=_args->>'content' WHERE id=p.id AND user_id=_user_id;
  ELSE RAISE EXCEPTION 'Unknown plan action'; END IF;
 END IF;
 next_plan:=public.activate_queued_plan(_user_id);
 RETURN jsonb_build_object('ok',true,'next_plan',next_plan);
END $$;
REVOKE EXECUTE ON FUNCTION public.plan_lifecycle(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.plan_lifecycle(uuid,text,jsonb) TO authenticated,service_role;