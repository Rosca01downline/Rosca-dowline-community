import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({error:"Method not allowed"}), {status:405,headers:{...corsHeaders,"Content-Type":"application/json"}});
  try {
    const url=Deno.env.get("SUPABASE_URL"), anonKey=Deno.env.get("SUPABASE_ANON_KEY"), serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!url||!anonKey||!serviceKey) throw new Error("Tsy feno ny configuration Supabase.");
    const token=(req.headers.get("Authorization")||"").replace(/^Bearer\\s+/i,"");
    if(!token) return new Response(JSON.stringify({error:"Tsy tafiditra ny Admin."}),{status:401,headers:{...corsHeaders,"Content-Type":"application/json"}});
    const caller=createClient(url,anonKey,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false}});
    const {data:userData,error:userError}=await caller.auth.getUser(token);
    if(userError||!userData.user) return new Response(JSON.stringify({error:"Session invalide."}),{status:401,headers:{...corsHeaders,"Content-Type":"application/json"}});
    const {data:profile,error:profileError}=await caller.from("profiles").select("role").eq("id",userData.user.id).single();
    if(profileError||profile?.role!=="admin") return new Response(JSON.stringify({error:"Admin uniquement."}),{status:403,headers:{...corsHeaders,"Content-Type":"application/json"}});
    const body=await req.json(), targetUserId=String(body?.user_id||"");
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) return new Response(JSON.stringify({error:"Identifiant utilisateur invalide."}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
    const admin=createClient(url,serviceKey,{auth:{persistSession:false}});
    const {data:target,error:targetError}=await admin.auth.admin.getUserById(targetUserId);
    if(targetError||!target.user) return new Response(JSON.stringify({error:"Kaonty tsy hita."}),{status:404,headers:{...corsHeaders,"Content-Type":"application/json"}});
    if(target.user.email_confirmed_at) return new Response(JSON.stringify({success:true,already_confirmed:true}),{headers:{...corsHeaders,"Content-Type":"application/json"}});
    const {error:updateError}=await admin.auth.admin.updateUserById(targetUserId,{email_confirm:true});
    if(updateError) throw updateError;
    return new Response(JSON.stringify({success:true,already_confirmed:false}),{headers:{...corsHeaders,"Content-Type":"application/json"}});
  } catch(error) {
    return new Response(JSON.stringify({error:error?.message||"Erreur serveur."}),{status:500,headers:{...corsHeaders,"Content-Type":"application/json"}});
  }
});