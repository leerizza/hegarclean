import { describe, expect, it } from "vitest";
import { addDays, endTime, fmtDuration, jobMessage, outsideWorkday, parseDurationHours, todayJakarta, weekDays, weekStart } from "@/server/admin/scheduling";

describe("scheduling helpers", () => {
  it("weeks run Monday to Sunday", () => {
    expect(weekStart("2027-03-10")).toBe("2027-03-08"); // Wednesday
    expect(weekStart("2027-03-14")).toBe("2027-03-08"); // Sunday
    expect(weekStart("2027-03-08")).toBe("2027-03-08");
    expect(weekDays("2027-03-08")).toHaveLength(7);
    expect(weekDays("2027-03-08").at(-1)).toBe("2027-03-14");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("invalid week input falls back to the current Jakarta week", () => {
    const now = new Date("2027-03-09T20:00:00Z"); // already Wednesday 10 March in Jakarta
    expect(todayJakarta(now)).toBe("2027-03-10");
    expect(weekStart("bukan-tanggal", now)).toBe("2027-03-08");
    expect(weekStart("2027-13-45", now)).toBe("2027-03-08");
  });

  it("parses durations in hours", () => {
    expect(parseDurationHours("3")).toBe(180);
    expect(parseDurationHours("2,5")).toBe(150);
    expect(parseDurationHours("1.25")).toBe(75);
    expect(parseDurationHours("0,25")).toBeNull();
    expect(parseDurationHours("13")).toBeNull();
    expect(parseDurationHours("abc")).toBeNull();
    expect(fmtDuration(150)).toBe("2 jam 30 menit");
    expect(fmtDuration(120)).toBe("2 jam");
  });

  it("end times and working-hour warnings", () => {
    expect(endTime("09:00", 150)).toBe("11:30");
    expect(endTime("22:00", 180)).toBe("01:00 (+1 hari)");
    expect(outsideWorkday("08:00", 540)).toBe(false); // 08:00–17:00
    expect(outsideWorkday("07:30", 60)).toBe(true);
    expect(outsideWorkday("15:00", 180)).toBe(true);
  });

  it("job message has what the team needs on site", () => {
    const m = jobMessage({
      reference: "HC-270310-AB12",
      dateLabel: "Rab, 10 Mar 2027",
      start: "09:00",
      durationMinutes: 180,
      customerName: "Rina",
      customerPhone: "6281234567890",
      area: "Cimahi",
      address: "Jl. Contoh 1",
      items: ["Sofa standar ×2"],
      team: [
        { name: "Asep", isLead: true },
        { name: "Budi", isLead: false },
      ],
    });
    expect(m).toContain("HC-270310-AB12");
    expect(m).toContain("Jam: 09:00–12:00 (perkiraan 3 jam)");
    expect(m).toContain("Rina (081234567890)");
    expect(m).toContain("- Sofa standar ×2");
    expect(m).toContain("Tim: Asep (ketua), Budi");
  });
});
