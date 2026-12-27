import { api } from "./api";

const path = id => "/projects/" + id + "/deliveries";
const tags = (_, __, { id }) => [{ type: "Monitoring", id }];

export const monitoring = api.enhanceEndpoints({ addTagTypes: ["Monitoring"] }).injectEndpoints({
  endpoints: builder => ({
    deliveryAnalytics: builder.query({
      query: ({ id, days }) => ({ url: path(id) + "/analytics", params: { days } }),
      transformResponse: response => response.data,
      providesTags: tags,
    }),
    deliveryHistory: builder.query({
      query: ({ id, state, before }) => ({
        url: path(id), params: { state: state || undefined, before },
      }),
      transformResponse: response => response.data,
      providesTags: tags,
    }),
    replayDelivery: builder.mutation({
      query: ({ id, deliveryId }) => ({ url: path(id) + "/" + deliveryId + "/retry", method: "POST" }),
      invalidatesTags: tags,
    }),
  }),
});
