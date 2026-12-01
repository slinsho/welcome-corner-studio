
CREATE POLICY "Users can delete their own activity"
ON public.activity_feed FOR DELETE TO authenticated
USING (auth.uid() = user_id);
