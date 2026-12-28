import { api } from "./api";

const path = id => "/projects/" + id + "/webhook-endpoints";
const tags = id => [{ type: "Webhook", id }];

export const webhooks = api.enhanceEndpoints({ addTagTypes: ["Webhook"] }).injectEndpoints({
  endpoints: builder => ({
    listWebhooks: builder.query({
      query: path,
      transformResponse: response => response.data,
      providesTags: (_, __, id) => tags(id),
      keepUnusedDataFor: 0,
    }),
    changeWebhook: builder.mutation({
      async queryFn({ id, endpointId, action, body, reveal }, _context, _options, request) {
        const url = action === "add" ? path(id)
          : path(id) + "/" + endpointId + (action === "toggle" ? "/status" : "");
        const method = { add: "POST", edit: "PATCH", toggle: "PATCH", delete: "DELETE" }[action];
        const { data, error } = await request({ url, method, body, cache: "no-store" });
        if (error) return { error: { status: error.status, error: error.data?.message || "Could not update webhook endpoints." } };
        // Keep the one-time signing secret out of the Redux store.
        if (action === "add") reveal(data.data.signingSecret);
        return { data: null };
      },
      invalidatesTags: (_, __, { id }) => tags(id),
    }),
  }),
});
