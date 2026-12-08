import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: "Voice retention service configuration is incomplete." }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${serviceRoleKey}`) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: expired, error: listError } = await supabase
    .from("community_voice_messages")
    .select("id,storage_path")
    .lte("expires_at", new Date().toISOString())
    .limit(1000);

  if (listError) {
    console.error("Could not list expired voice messages.", listError.message);
    return Response.json({ error: `Could not list expired voice messages: ${listError.message}` }, { status: 500 });
  }
  if (!expired?.length) {
    return Response.json({ deleted: 0 });
  }

  const filesByFolder = new Map<string, Set<string>>();
  for (const message of expired) {
    const separator = message.storage_path.lastIndexOf("/");
    const folder = message.storage_path.slice(0, separator);
    const filename = message.storage_path.slice(separator + 1);
    const filenames = filesByFolder.get(folder) ?? new Set<string>();
    filenames.add(filename);
    filesByFolder.set(folder, filenames);
  }

  const existingPaths: string[] = [];
  for (const [folder, filenames] of filesByFolder) {
    let offset = 0;
    while (filenames.size > 0) {
      const { data: files, error: listFilesError } = await supabase.storage
        .from("community-voice")
        .list(folder, { limit: 1000, offset });
      if (listFilesError) {
        console.error("Could not inspect expired voice folder.", listFilesError.message);
        return Response.json({ error: `Could not inspect expired voice files: ${listFilesError.message}` }, { status: 500 });
      }

      for (const file of files ?? []) {
        if (filenames.delete(file.name)) existingPaths.push(`${folder}/${file.name}`);
      }
      if (!files || files.length < 1000) break;
      offset += files.length;
    }
  }

  if (existingPaths.length) {
    const { error: storageError } = await supabase.storage.from("community-voice").remove(existingPaths);
    if (storageError) {
      console.error("Could not remove expired voice files.", storageError.message);
      return Response.json({ error: `Could not remove expired voice files: ${storageError.message}` }, { status: 500 });
    }
  }

  const { error: recordsError } = await supabase
    .from("community_voice_messages")
    .delete()
    .in("id", expired.map((message) => message.id));
  if (recordsError) {
    console.error("Voice files were removed, but expiry records need retrying.", recordsError.message);
    return Response.json({ error: `Voice files were removed, but expiry records need retrying: ${recordsError.message}` }, { status: 500 });
  }

  return Response.json({ deleted: expired.length });
});
