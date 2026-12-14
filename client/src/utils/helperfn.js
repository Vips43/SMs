const dateFormat = (date) => {
  // Return null entirely if there is no valid date
  if (!date) return null;
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) return null;

  return {
    time: parsedDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/kolkata",
    }),
    date: parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    dateWord: parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    dateWithDay: parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      weekday: "short",
    }),
    fullDateAndTime: parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/kolkata",
    }),
  };
};

export const formatTime12h = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return "N/A";
  const [hoursStr, minutesStr] = timeStr.split(":");
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeStr;

  const period = hours >= 12 ? "PM" : "AM";
  const twelveHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(twelveHour).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`;
};

const convertIsoDate = (val) => new Date(val).toISOString().split("T")[0];

const dateCompare = (a, b) => {
  return convertIsoDate(a) === convertIsoDate(b);
};

const greaterThanToday = (a, b) => {
  const dateA = convertIsoDate(a);
  const dateB = convertIsoDate(b);
  return new Date(dateA).getTime() >= new Date(dateB).getTime();
};

const userLocation = () => {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          lognitude: position.coords.longitude,
        });
      },
      (error) => {
        reject(error);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 },
    );
  });
};
const getStatusStyle = (val) => {
  switch (val) {
    case "Present":
      return {
        btn: "btn-accent shadow-emerald-500/30 hover:shadow-emerald-500/50",
        ring: "bg-emerald-500/15",
        icon: "✓",
        label: "Marked (Present)",
        text: "text-emerald-500",
        bg: "bg-emerald-500",
      };
    case "Absent":
      return {
        btn: "btn-error shadow-rose-500/30 hover:shadow-rose-500/50",
        ring: "bg-rose-500/15",
        icon: "✘",
        label: "Marked (Absent)",
        text: "text-rose-500",
        bg: "bg-rose-500",
      };
    case "Half-day":
      return {
        btn: "btn-warning shadow-amber-500/30 hover:shadow-amber-500/50",
        ring: "bg-amber-500/15",
        icon: "½",
        label: "Marked (Half-Day)",
        text: "text-amber-500",
        bg: "bg-amber-500",
      };
    default:
      return {
        btn: "btn-primary shadow-primary/30 hover:shadow-primary/50",
        ring: "bg-primary/15",
        icon: "👆",
        label: "Tap to Check-In",
        text: "text-primary",
        bg: "bg-neutral-500 text-white outline-dashed outline-1",
      };
  }
};

const dashboardStatsColor = (label) => {
  switch (label) {
    case "Total Records":
      return {
        bg: "bg-gradient-to-br from-sky-100 to-blue-600/80 border-blue-200",
        title: "text-slate-700",
        value: "text-[#f96316]",
      };
    case "Total Present":
      return {
        bg: "bg-gradient-to-br from-emerald-200 to-green-600/85 border-emerald-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    case "Total Absent":
      return {
        bg: "bg-gradient-to-br from-rose-200 to-red-600/85 border-rose-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    case "Total HalfDay":
      return {
        bg: "bg-gradient-to-br from-amber-200 to-orange-600/85 border-amber-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    case "Total CheckIns":
      return {
        bg: "bg-gradient-to-br from-teal-200 to-cyan-600/85 border-teal-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    case "Total CheckOuts":
      return {
        bg: "bg-gradient-to-br from-orange-300 to-rose-600/90 border-orange-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    case "Avg Working Hours":
      return {
        bg: "bg-gradient-to-br from-slate-300 to-indigo-600/80 border-slate-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    case "Total Users":
      return {
        bg: "bg-gradient-to-br from-indigo-200 to-blue-600/85 border-indigo-300",
        title: "text-slate-800",
        value: "text-slate-900",
      };
    default:
      return {
        bg: "bg-gradient-to-br from-slate-100 to-slate-200 border-slate-300",
        title: "text-slate-700",
        value: "text-slate-900",
      };
  }
};

export {
  dateFormat,
  greaterThanToday,
  dateCompare,
  userLocation,
  getStatusStyle,
  dashboardStatsColor,
};
