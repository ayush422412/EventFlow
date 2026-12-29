import { api } from "./api";
export const workspace = api.injectEndpoints({
  endpoints: b=>({
    activity:b.query({
      query:({id,range,start,end})=>{
        const to=range==="custom"?new Date(end+"T23:59:59.999"):new Date();
        const from=range==="custom"?new Date(start+"T00:00"):new Date(+to-Number(range)*60000);
        return {url:"/workspace/"+id+"/activity",params:{from:from.toISOString(),to:to.toISOString()}};
      },providesTags:["Monitoring"]
    }),
    health:b.query({query:()=>"/health"}),
    eventDetail:b.query({query:({id,event})=>"/projects/"+id+"/events/"+event,keepUnusedDataFor:0})
  })
});
