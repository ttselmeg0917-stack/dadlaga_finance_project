import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
const SUPABASE_URL="https://tevjhnaadhsbieymjrys.supabase.co"
const SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRldmpobmFhZGhzYmlleW1qcnlzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY5Njk0NzAsImV4cCI6MjEwMjU0NTQ3MH0.BIpNVKsnwQfxIFUFIyyM_QHosHesJbpG0VjeL-7hMhY"
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
if (supabase.auth){
    console.log("холбогдсон байна")
    console.log ("supabase.auth")
}