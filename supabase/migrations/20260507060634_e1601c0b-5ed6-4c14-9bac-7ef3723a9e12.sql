DROP POLICY IF EXISTS "Admins can create battles" ON public.battles;
CREATE POLICY "Admins can create battles"
ON public.battles
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));