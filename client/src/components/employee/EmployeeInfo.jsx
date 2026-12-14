import { useGetSingleEmp } from "@/hooks/empHooks";
import { dateFormat } from "@/utils/helperfn";
import { useState } from "react";
import { useParams } from "react-router-dom";
import ModalButton from "../oth/ModalButton";

const formatLocation = (loc) => {
  const coords = loc?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return "---";
  const [lng, lat] = coords;
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
};

const formatChangedBy = (person) => {
  if (!person) return "---";
  return [person.firstname, person.middlename, person.lastname]
    .filter(Boolean)
    .join(" ");
};

const formatCurrency = (val) => {
  if (val === undefined || val === null || val === "") return "---";
  return `₹${Number(val).toLocaleString("en-IN")}`;
};

function EmployeeInfo() {
  const { id } = useParams();
  const [tab, seTab] = useState({ id: "advance", status: true });

  const { data: emp, isPending: empLoading, error } = useGetSingleEmp({ id });

  const tabOptions = [
    { id: "advance", label: "Advance" },
    { id: "attendence", label: "Attendance" },
    { id: "allowance", label: "Allowance" },
  ];

  return (
    <div className="p-3 sm:p-6 h-full min-h-0 flex flex-col overflow-hidden bg-slate-50/50">
      <div className="flex items-center justify-between mb-3 sm:mb-4 shrink-0">
        <h3 className="text-2xl sm:text-3xl font-bold text-[#0b324d] tracking-tight">
          Employee Details
        </h3>
      </div>

      {empLoading ? (
        <div className="space-y-4">
          <div className="skeleton h-36 w-full rounded-2xl"></div>
          <div className="skeleton h-12 w-full rounded-xl"></div>
          <div className="skeleton h-64 w-full rounded-xl"></div>
        </div>
      ) : !emp || error ? (
        <div className="text-center mt-16 text-rose-600 font-semibold">
          {error || "Employee not found"}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-3 sm:gap-4 overflow-hidden">
          <div className="flex items-center gap-4 sm:gap-6 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs shrink-0">
            <img
              src={emp.photo || ""}
              alt="profile pic"
              className="h-20 w-20 sm:h-28 sm:w-28 object-cover rounded-xl border border-slate-200 shadow-xs shrink-0 bg-slate-100"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="truncate text-lg sm:text-xl font-bold text-slate-900 capitalize">
                  {[emp?.firstname, emp?.middlename, emp?.lastname]
                    .filter(Boolean)
                    .join(" ")}
                </h4>
                {emp?.role && (
                  <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider rounded-full bg-[#12486b]/10 text-[#12486b] border border-[#12486b]/20">
                    {emp.role}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs sm:text-sm text-slate-600 pt-1">
                <p className="truncate">
                  <span className="font-medium text-slate-400">DOB: </span>
                  <span className="text-slate-800 font-medium">
                    {emp?.dob ? dateFormat(emp.dob)?.date : "---"}
                  </span>
                </p>
                {emp?.email && (
                  <p className="truncate">
                    <span className="font-medium text-slate-400">Email: </span>
                    <span className="text-slate-800 font-medium">
                      {emp.email}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div
            role="tablist"
            className="tabs tabs-box flex-nowrap overflow-x-auto bg-theme-bg p-1.5 rounded-xl shadow-xs shrink-0 gap-1"
          >
            {tabOptions.map((ta) => {
              const isActive = tab?.id === ta.id;
              return (
                <button
                  key={ta.id}
                  type="button"
                  role="tab"
                  className={`tab tab-sm sm:tab-md font-semibold transition-all rounded-lg shrink-0 ${
                    isActive
                      ? "bg-[#f96316] text-white shadow-sm"
                      : "text-white/80 hover:text-white hover:bg-theme-hover/60"
                  }`}
                  onClick={() => seTab({ id: ta.id, status: true })}
                >
                  {ta.label}
                </button>
              );
            })}
          </div>

          {tab?.id === "attendence" && (
            <EmpAttendenceList records={emp?.attendenceRecords || []} />
          )}
          {tab?.id === "advance" && (
            <EmpAdvanceList records={emp?.advanceRecords || []} />
          )}
          {tab?.id === "allowance" && (
            <EmpAllowanceList records={emp?.salaryDetails || {}} />
          )}
        </div>
      )}
    </div>
  );
}

export default EmployeeInfo;

function EmpAttendenceList({ records }) {
  return (
    <div className="flex-1 min-h-0 min-w-0 max-h-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="table table-pin-rows w-full min-w-full">
        <thead className="sticky top-0 z-20 *:bg-theme-bg-light *:text-[#0b324d] *:font-semibold">
          <tr>
            <th>Date</th>
            <th>Check-In Time</th>
            <th>Check-Out Time</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100 text-sm">
          {records?.length > 0 ? (
            records.map((record) => {
              const dateLabel = dateFormat(record?.createdAt)?.date || "---";
              const checkIn = dateFormat(record?.checkInTime)?.time || "---";
              const checkOut = dateFormat(record?.checkOutTime)?.time || "---";
              const histories = record?.history || [];

              return (
                <tr key={record._id} className="hover:bg-slate-50/80">
                  <td className="whitespace-nowrap font-medium text-slate-800">
                    {dateLabel}
                  </td>
                  <td className="whitespace-nowrap text-slate-600">{checkIn}</td>
                  <td className="whitespace-nowrap text-slate-600">
                    {checkOut}
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="px-2 py-0.5 text-xs font-medium rounded-md bg-slate-100 text-slate-700 capitalize">
                      {record?.status || "---"}
                    </span>
                  </td>

                  <td className="whitespace-nowrap">
                    <ModalButton
                      title="History"
                      btn="btn-sm bg-[#12486b] hover:bg-[#0b324d] text-white border-0"
                      id={`${record._id}_history`}
                    >
                      <div className="p-1">
                        <h3 className="text-xl font-bold text-[#0b324d] mb-3">
                          History ({histories.length})
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {histories.map((his) => (
                            <div
                              key={his._id}
                              className="card bg-slate-50 border border-slate-200 rounded-xl shadow-xs"
                            >
                              <div className="card-body p-3.5 gap-1.5 text-sm">
                                <p>
                                  <strong className="text-slate-700">
                                    Action:
                                  </strong>{" "}
                                  {his?.action || "---"}
                                </p>
                                <p>
                                  <strong className="text-slate-700">
                                    Time:
                                  </strong>{" "}
                                  {dateFormat(his?.date)?.time || "---"}
                                </p>
                                <p>
                                  <strong className="text-slate-700">
                                    Reason:
                                  </strong>{" "}
                                  {his?.reason || "---"}
                                </p>
                                <p>
                                  <strong className="text-slate-700">
                                    Status:
                                  </strong>{" "}
                                  {his?.status || "---"}
                                </p>
                                <p>
                                  <strong className="text-slate-700">
                                    By:
                                  </strong>{" "}
                                  {formatChangedBy(his?.changedBy)}
                                </p>
                                <p className="break-words">
                                  <strong className="text-slate-700">
                                    Location:
                                  </strong>{" "}
                                  {formatLocation(his?.location)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </ModalButton>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={5} className="text-center py-10 text-slate-400">
                No attendance records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function EmpAdvanceList({ records }) {
  const totalAdvance =
    records?.reduce((sum, rec) => sum + (Number(rec?.amount) || 0), 0) || 0;

  return (
    <div className="flex-1 min-h-0 min-w-0 overflow-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="table min-w-full w-full">
        <thead className="sticky top-0 z-10 *:bg-theme-bg-light *:text-[#0b324d] *:font-semibold">
          <tr>
            <th>Date</th>
            <th>Amount</th>
            <th>Note</th>
            <th>Given By</th>
            <th>Image</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {records?.length > 0 ? (
            records.map((rec, index) => {
              const givenByName = [
                rec?.givenBy?.firstname,
                rec?.givenBy?.middlename,
                rec?.givenBy?.lastname,
              ]
                .filter(Boolean)
                .join(" ");
              const isNearBottom = index >= records.length - 3;

              return (
                <tr key={rec._id} className="hover:bg-slate-50/80">
                  <td className="whitespace-nowrap text-slate-700">
                    {dateFormat(rec.date)?.date}
                  </td>
                  <td className="whitespace-nowrap font-semibold text-slate-900">
                    {formatCurrency(rec.amount)}
                  </td>
                  <td className="text-slate-600">{rec.note || "---"}</td>
                  <td className="text-slate-700">{givenByName || "---"}</td>
                  <td>
                    {rec?.image ? (
                      <div
                        className={`dropdown dropdown-left ${
                          isNearBottom ? "dropdown-top" : "dropdown-bottom"
                        }`}
                      >
                        <div
                          tabIndex={0}
                          role="button"
                          className="btn btn-xs bg-[#12486b] hover:bg-[#f96316] text-white border-0"
                        >
                          Show
                        </div>
                        <div
                          tabIndex={-1}
                          className="dropdown-content menu bg-white rounded-xl z-30 w-60 p-2 shadow-xl border border-slate-200"
                        >
                          <img
                            src={rec.image}
                            alt={rec.note || "Advance receipt"}
                            className="max-h-72 w-full rounded-lg object-cover"
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">No image</span>
                    )}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={5} className="text-center py-10 text-slate-400">
                No advance records found.
              </td>
            </tr>
          )}
        </tbody>
        <tfoot className="sticky bottom-0 z-20 bg-[#0b324d] text-white font-semibold">
          <tr>
            <td>Total Advance</td>
            <td className="whitespace-nowrap text-[#f96316] font-bold">
              {formatCurrency(totalAdvance)}
            </td>
            <td colSpan={3} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function EmpAllowanceList({ records }) {
  const allowances = records?.allowance || [];

  const salaryMetrics = [
    {
      label: "Current Salary",
      value: formatCurrency(records?.currentSalary),
      highlight: true,
    },
    {
      label: "Basic Pay",
      value: formatCurrency(records?.basicPay),
    },
    {
      label: "Professional Tax (PT)",
      value: formatCurrency(records?.PT),
    },
    {
      label: "ESIC",
      value: records?.ESIC || "---",
    },
    {
      label: "UAN",
      value: records?.UAN || "---",
    },
  ];

  return (
    <div className="flex-1 min-h-0 overflow-auto space-y-4 pr-0.5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <h3 className="text-base font-bold text-[#0b324d] mb-3">
          Salary Details
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {salaryMetrics.map((item) => (
            <div
              key={item.label}
              className={`rounded-xl p-3 border ${
                item.highlight
                  ? "bg-gradient-to-br from-sky-50 to-blue-100/70 border-blue-200"
                  : "bg-slate-50/80 border-slate-200/80"
              }`}
            >
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {item.label}
              </span>
              <span
                className={`mt-1 block text-base sm:text-lg font-bold truncate ${
                  item.highlight ? "text-[#f96316]" : "text-slate-900"
                }`}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="grid grid-cols-3 gap-2 bg-theme-bg-light px-4 py-2.5 text-xs sm:text-sm font-semibold text-theme-bg-hard border-b border-slate-200">
          <span>Allowance Name</span>
          <span>Start Date</span>
          <span>Amount</span>
        </div>

        {allowances.length > 0 ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {allowances.map((all, idx) => (
              <li
                key={all?._id || idx}
                className="grid grid-cols-3 gap-2 px-4 py-3 items-center hover:bg-slate-50/80"
              >
                <span className="font-medium text-slate-800">
                  {all?.name || "---"}
                </span>
                <span className="text-slate-600">
                  {all?.date ? dateFormat(all.date)?.date : "---"}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(all?.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-slate-400">
            No allowances found.
          </p>
        )}
      </div>
    </div>
  );
}