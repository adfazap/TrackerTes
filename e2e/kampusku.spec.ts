import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { expect, test, type APIRequestContext } from "@playwright/test";

const origin = "http://localhost:3101";
const headers = { Origin: origin };

const SAMPLE_SELFIE =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

async function signUp(client: APIRequestContext, label: string) {
  const data = {
    name: label,
    email: `kampusku-${randomUUID()}@example.com`,
    password: "KampusKu-test-password-123!",
  };
  let response = await client.post("/api/auth/sign-up/email", {
    headers,
    data,
  });
  if (response.status() === 429) {
    const seconds = Number(response.headers()["retry-after"] || 10);
    await delay((seconds + 0.1) * 1000);
    response = await client.post("/api/auth/sign-up/email", { headers, data });
  }
  expect(response.status()).toBe(200);
}

test("KampusKu API endpoints require authentication", async ({ request }) => {
  for (const [method, url] of [
    ["GET", "/api/courses"],
    ["POST", "/api/courses"],
    ["GET", "/api/sessions"],
    ["GET", "/api/expenses"],
    ["GET", "/api/routine"],
  ]) {
    const res = await request.fetch(url, { method, headers });
    expect(res.status()).toBe(401);
  }
});

test("KampusKu courses, geofencing check-in, empty class neutrality, expenses, and routine persist with account isolation", async ({
  request,
  playwright,
}) => {
  await signUp(request, "Mahasiswa Satu");

  // 1. Create master course (SCH-01)
  const courseRes = await request.post("/api/courses", {
    headers,
    data: {
      name: "Algoritma & Pemrograman",
      dayOfWeek: 1,
      startTime: "08:00",
      endTime: "10:00",
      buildingName: "Gedung Fasilkom R.302",
      latitude: -6.3645,
      longitude: 106.8286,
      radiusMeters: 100,
    },
  });
  expect(courseRes.status()).toBe(201);
  const { data: course } = await courseRes.json();
  expect(course.name).toBe("Algoritma & Pemrograman");

  // 2. Create replacement session for a fixed date (SCH-04)
  const repRes = await request.post("/api/sessions", {
    headers,
    data: {
      courseId: course.id,
      sessionDate: "2026-11-30",
      startTime: "13:30",
      endTime: "15:30",
    },
  });
  expect(repRes.status()).toBe(201);
  const { data: session } = await repRes.json();
  expect(session.isReplacement).toBe(true);

  // 3. Geofencing check-in outside radius (> 100m) must be rejected with 422
  const farRes = await request.post(`/api/sessions/${session.id}/checkin`, {
    headers,
    data: {
      checkinLat: -6.35,
      checkinLng: 106.8286,
      selfieUrl: SAMPLE_SELFIE,
    },
  });
  expect(farRes.status()).toBe(422);
  expect((await farRes.json()).error.code).toBe("OUT_OF_RADIUS");

  // 4. Geofencing check-in inside radius (<= 100m) succeeds
  const nearRes = await request.post(`/api/sessions/${session.id}/checkin`, {
    headers,
    data: {
      checkinLat: -6.3644,
      checkinLng: 106.8286,
      selfieUrl: SAMPLE_SELFIE,
    },
  });
  expect(nearRes.status()).toBe(200);
  const { data: checkedIn } = await nearRes.json();
  expect(checkedIn.status).toBe("attended");
  expect(checkedIn.checkinDistanceMeters).toBeLessThanOrEqual(100);

  // 5. Create another session and mark it empty_class — percentage stays 100%
  const emptyRep = await request.post("/api/sessions", {
    headers,
    data: {
      courseId: course.id,
      sessionDate: "2026-12-01",
      startTime: "08:00",
      endTime: "10:00",
    },
  });
  const emptySessionId = (await emptyRep.json()).data.id;
  const markEmpty = await request.patch(`/api/sessions/${emptySessionId}`, {
    headers,
    data: { status: "empty_class", notes: "Dosen dinas luar" },
  });
  expect(markEmpty.status()).toBe(200);

  const summaryRes = await (
    await request.get("/api/sessions?scope=all")
  ).json();
  expect(summaryRes.summary.attended).toBe(1);
  expect(summaryRes.summary.emptyClass).toBe(1);
  expect(summaryRes.summary.percentage).toBe(100);

  // 6. Expense CRUD (EXP-01 & EXP-03)
  const expRes = await request.post("/api/expenses", {
    headers,
    data: {
      amount: 3500,
      category: "Transport",
      description: "Tap KRL Depok - UI",
      expenseDate: "2026-11-30",
      expenseTime: "07:05",
    },
  });
  expect(expRes.status()).toBe(201);
  const { data: expense } = await expRes.json();
  expect(expense.amount).toBe(3500);

  const expList = await (
    await request.get("/api/expenses?date=2026-11-30")
  ).json();
  expect(expList.summary.todayTotal).toBe(3500);

  // 7. Routine checklist persistence (SCH-02)
  const routinePut = await request.put("/api/routine", {
    headers,
    data: { routineDate: "2026-11-30", stepKey: "krl", completed: true },
  });
  expect(routinePut.status()).toBe(200);
  const routineGet = await (
    await request.get("/api/routine?date=2026-11-30")
  ).json();
  expect(routineGet.data.krl).toBe(true);

  // 8. Cross-account isolation
  const other = await playwright.request.newContext({ baseURL: origin });
  try {
    await signUp(other, "Mahasiswa Dua");
    expect((await (await other.get("/api/courses")).json()).data).toEqual([]);
    expect((await (await other.get("/api/expenses")).json()).data).toEqual([]);
    expect(
      (await other.delete(`/api/courses/${course.id}`, { headers })).status(),
    ).toBe(404);
    expect(
      (await other.delete(`/api/expenses/${expense.id}`, { headers })).status(),
    ).toBe(404);
  } finally {
    await other.dispose();
  }
});
