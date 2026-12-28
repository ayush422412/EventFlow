import { Link, useParams } from "react-router-dom";
import { projectApi } from "../services/project.api";
import DeliveryStats from "../components/dashboard/deliveryStats";
import DeliveryLog from "../components/dashboard/deliveryLog";

export default function Monitoring() {
  const { id } = useParams();
  const valid = /^[a-f0-9]{24}$/i.test(id);
  const { currentData, isError, refetch } = projectApi.useGetProjectQuery(id, { skip: !valid });
  return (
    <>
      <Link className="text-sm font-semibold text-indigo-700 wrap-anywhere"
        to={currentData ? "/dashboard/projects/" + id : "/dashboard/projects"}>
        ← {currentData?.name || "Projects"}
      </Link>
      {!valid ? <p role="alert">Invalid project.</p>
        : isError ? <button className="primary" onClick={() => refetch()}>Retry project</button>
        : !currentData ? <p role="status">Loading project…</p>
        : <div key={id} className="space-y-6"><DeliveryStats id={id} /><DeliveryLog id={id} /></div>}
    </>
  );
}
