import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { clearInspection } from "./inspection";
import { clearUser } from "../features/auth/auth.slice";

const request = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || "/api/v1",
  credentials: "include",
});

export const api = createApi({
  reducerPath: "api",
  baseQuery: async (args, context, options) => {
    const user = context.getState().auth.user;
    const result = await request(args, context, options);
    if (result.error?.status === 401 && user && context.getState().auth.user === user) {
      context.dispatch(api.util.resetApiState());
      clearInspection();
      context.dispatch(clearUser());
    }
    return result;
  },
  tagTypes: ["User", "Project", "ApiKey", "Monitoring"],
  endpoints: () => ({}),
});
