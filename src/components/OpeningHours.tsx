// OpeningHours.tsx
// The restaurant's opening hours for each day of the week (backend #28).
// Shown on the Menu page inside a <details> box, which starts CLOSED:
// the customer only sees "Opening hours" and can click it to open the list.
// (Show only what the user needs at first sight.)

// Props = the input from MenuPage: the opening_hours JSONB from the backend,
// e.g. { mon: "11:00-23:00", ..., sun: "12:00-22:00" }. A missing day = closed all day.
type OpeningHoursProps = {
  hours: Record<string, string>;
};

// The keys used in opening_hours, Monday first, plus the full day name to show
const DAYS = [
  { key: "mon", name: "Monday" },
  { key: "tue", name: "Tuesday" },
  { key: "wed", name: "Wednesday" },
  { key: "thu", name: "Thursday" },
  { key: "fri", name: "Friday" },
  { key: "sat", name: "Saturday" },
  { key: "sun", name: "Sunday" },
];

// JavaScript's getDay() gives 0 for Sunday, 1 for Monday ... 6 for Saturday.
// This list turns that number into our key, so we can make TODAY bold.
const TODAY_KEY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][
  new Date().getDay()
];

// Turns "11:00-23:00" into "11:00 to 23:00" (easier to read)
function showHours(hours: string): string {
  return hours.replace("-", " to ");
}

function OpeningHours({ hours }: OpeningHoursProps) {
  return (
    <details className="opening-hours">
      <summary>Opening hours</summary>
      <ul>
        {/* One row per day. key = unique name React uses to track each row */}
        {DAYS.map((day) => (
          <li
            key={day.key}
            className={day.key === TODAY_KEY ? "today" : undefined}
          >
            <span>{day.name}</span>
            {/* "in" checks if the day is in the object; if not, it's closed */}
            <span>
              {day.key in hours ? showHours(hours[day.key]) : "Closed"}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default OpeningHours;
