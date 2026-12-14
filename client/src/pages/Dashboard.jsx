/* eslint-disable */
import React, { useState } from "react";
import DashboardStats from "@/components/admin/DashboardStats";
import DashboardTable from "@/components/admin/DashboardTable";
import {
  useGetDashboardStats,
  useGetDashboardUserStats,
  useGetMonthlyReports,
  usePlayTestNotification,
} from "@/hooks/authHooks";
import ModalButton from "@/components/oth/ModalButton";

const TABS = [
  {
    label: "All Present",
    prop: "presents",
    key: "allPresent",
    name: "presents",
  },
  { label: "All Absents", prop: "absents", key: "allAbsent", name: "absents" },
  { label: "Half-Day", prop: "halfday", key: "allHalfday", name: "halfday" },
  {
    label: "All Checkouts",
    prop: "checkouts",
    key: "allCheckouts",
    name: "checkouts",
  },
];

function Dashboard() {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [month, setMonth] = useState(() =>
    new Date()
      .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
      .slice(0, 7),
  );
  // const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
  const { data: userStats } = useGetDashboardUserStats(date, {
    staleTime: 3 * 60 * 1000,
  });
  const { data: statsData, isPending: gettingStats } = useGetDashboardStats(
    date,
    { staleTime: 3 * 60 * 1000 },
  );

  const { mutateAsync: reports } = useGetMonthlyReports();
  const { mutate: triggerTestNotification, isPending } =
    usePlayTestNotification();

  return (
    <div className="h-[calc(100dvh-5rem)] lg:h-dvh overflow-hidden px-4 sm:px-6 flex flex-col">
      <header className="my-3 shrink-0">
        <div className="flex justify-between items-center gap-2">
          <div>
            <h2 className="text-3xl font-bold">Dashboard</h2>
            <input
              type="date"
              className="input w-fit input-xs"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="ml-auto btn btn-xs "
            disabled={isPending}
            onClick={() => triggerTestNotification("6ad22c9508f3964cd999d419")}
          >
            {isPending ? "Sending..." : "Play"}
          </button>
          <ModalButton
            title="Reports"
            id="reports_modal"
            modalClass="w-full max-w-md "
            btn="btn-xs"
          >
            <div className="flex flex-col gap-4 p-2">
              <h4 className="text-2xl font-semibold">
                Generate Monthly Report
              </h4>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="report-month" className="text-sm font-semibold">
                  Pick Month
                </label>
                <input
                  id="report-month"
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="input input-bordered w-full"
                />
                <button
                  type="button"
                  className="mt-3 btn bg-theme-hover w-full text-white"
                  onClick={async () => await reports(month)}
                >
                  Download
                </button>
              </div>
            </div>
          </ModalButton>
        </div>
      </header>

      <div className="shrink-0">
        <DashboardStats gettingStats={gettingStats} statsData={statsData} />
      </div>

      <div className="tabs tabs-md tabs-box tabs-border content-start flex-1 min-h-0 mt-5 bg-theme-bg">
        {TABS.map((t, i) => (
          <React.Fragment key={t.prop}>
            <input
              type="radio"
              name="my_tabs_6"
              className="tab font-semibold text-white/80 hover:text-white checked:bg-[#f96316] checked:text-white rounded-lg transition-colors"
              aria-label={t.label}
              defaultChecked={i === 0}
            />
            <div className="tab-content bg-white border border-slate-200 border-t-0 p-0 rounded-b-xl shadow-sm w-full min-h-0 overflow-hidden">
              <DashboardTable
                {...{ [t.prop]: userStats?.[t.key] }}
                label={t.name}
              />
            </div>
          </React.Fragment>
        ))}

        {/* <input type="radio" name="my_tabs_6" className="tab font-bold" aria-label={'Duties'} />
        <div className="tab-content bg-base-100 border-base-300 p-0 rounded-b-box shadow-sm w-full h-[calc(100%-var(--tab-height))] min-h-0 overflow-hidden">
          <Duties dutyData={dutyData} currentDate={currentDate} setCurrentDate={setCurrentDate} />
        </div> */}
      </div>
    </div>
  );
}
export default Dashboard;
