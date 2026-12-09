import { settings } from '../fixtures/settingsDTO';
import { badRequest, http} from '../utils';

export const settingsHandlers = [
  http.get("/settings", async ({ response }) => {
    return response(200).json(settings);
  }),
  http.get("/settings/{id}", async ({ params, response }) => {
    const id = params.id;
    const setting = settings.find((s) => s.id === parseInt(id));
    return setting
      ? response(200).json(setting)
      : response.untyped(badRequest({ message: "Setting not found" }));
  }),
  // http.get("/settings/code/{code}", async ({ params, response }) => {
  //   const code = params.code;
  //   const setting = settings.find((s) => s.code === code);
  //   return setting
  //     ? response(200).json(setting)
  //     : response.untyped(badRequest({ message: "Setting not found" }));
  // }),
  // http.put("/settings/{code}", async ({ response }) => {
  //   return response(200).json(settings[0]);
  // }),
  // http.post("/settings/reset", async ({ response }) => {
  //   return response(200).json(true);
  // }),
];