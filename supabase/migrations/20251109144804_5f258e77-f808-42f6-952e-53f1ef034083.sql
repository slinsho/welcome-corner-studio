-- Fix coin_balances RLS: Users need UPDATE permission to receive coins
CREATE POLICY "Users can update their own balance"
ON coin_balances
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Ensure albums RLS is correct
DROP POLICY IF EXISTS "Users can create their own albums" ON albums;
CREATE POLICY "Users can create their own albums"
ON albums
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Ensure songs RLS is correct  
DROP POLICY IF EXISTS "Users can create their own songs" ON songs;
CREATE POLICY "Users can create their own songs"
ON songs
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);