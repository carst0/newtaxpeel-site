import { handleIntakeRequest } from "../../lib/intake.mjs";

export async function onRequest(context) {
  return handleIntakeRequest(context.request, {
    env: context.env,
    kv: context.env.INTAKE_LOG,
    r2: context.env.INTAKE_FILES,
  });
}
