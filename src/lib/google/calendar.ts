export interface GoogleMeetEventInput {
  summary: string;
  description: string;
  startTime: Date;
  endTime: Date;
  timezone: string;
  attendeeEmail: string;
  requestId: string;
}

export interface GoogleMeetEventResult {
  eventId: string;
  meetUrl: string;
  eventStatus: string;
  conferenceStatus: string;
}

function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const calendarId = process.env.GOOGLE_CALENDAR_ID || "primary";

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Google Calendar OAuth credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN) are not configured."
    );
  }

  return { clientId, clientSecret, refreshToken, calendarId };
}

export async function getGoogleAccessToken(): Promise<string> {
  const { clientId, clientSecret, refreshToken } = getGoogleConfig();

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth token refresh failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Google OAuth response did not include an access_token.");
  }

  return data.access_token;
}

function extractMeetUrl(event: {
  hangoutLink?: string;
  conferenceData?: {
    entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
    createRequest?: { status?: { statusCode?: string } };
  };
}): { meetUrl: string | null; conferenceStatus: string } {
  const statusCode =
    event.conferenceData?.createRequest?.status?.statusCode || "unknown";
  const videoEntry = event.conferenceData?.entryPoints?.find(
    (e) => e.entryPointType === "video" && e.uri
  );
  const meetUrl = videoEntry?.uri || event.hangoutLink || null;
  return { meetUrl, conferenceStatus: statusCode };
}

export async function createGoogleMeetEvent(
  input: GoogleMeetEventInput
): Promise<GoogleMeetEventResult> {
  const { calendarId } = getGoogleConfig();
  const accessToken = await getGoogleAccessToken();

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    calendarId
  )}/events?conferenceDataVersion=1&sendUpdates=all`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      summary: input.summary,
      description: input.description,
      start: {
        dateTime: input.startTime.toISOString(),
        timeZone: input.timezone,
      },
      end: {
        dateTime: input.endTime.toISOString(),
        timeZone: input.timezone,
      },
      attendees: [{ email: input.attendeeEmail }],
      conferenceData: {
        createRequest: {
          requestId: input.requestId,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar event creation failed (${res.status}): ${errText}`);
  }

  let event = await res.json();
  let { meetUrl, conferenceStatus } = extractMeetUrl(event);

  // Handle asynchronous conference creation if still pending
  if (!meetUrl && conferenceStatus === "pending" && event.id) {
    await new Promise((r) => setTimeout(r, 1200));
    const pollRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        calendarId
      )}/events/${encodeURIComponent(event.id)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (pollRes.ok) {
      event = await pollRes.json();
      const extracted = extractMeetUrl(event);
      meetUrl = extracted.meetUrl;
      conferenceStatus = extracted.conferenceStatus;
    }
  }

  if (!meetUrl) {
    throw new Error(
      `Google Meet conference entry point not generated (status: ${conferenceStatus}).`
    );
  }

  return {
    eventId: event.id,
    meetUrl,
    eventStatus: event.status || "confirmed",
    conferenceStatus,
  };
}

export async function updateGoogleMeetEvent(params: {
  eventId: string;
  startTime: Date;
  endTime: Date;
  timezone: string;
  summary?: string;
}): Promise<void> {
  const { calendarId } = getGoogleConfig();
  const accessToken = await getGoogleAccessToken();

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    calendarId
  )}/events/${encodeURIComponent(params.eventId)}?sendUpdates=all`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...(params.summary ? { summary: params.summary } : {}),
      start: {
        dateTime: params.startTime.toISOString(),
        timeZone: params.timezone,
      },
      end: {
        dateTime: params.endTime.toISOString(),
        timeZone: params.timezone,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar event update failed (${res.status}): ${errText}`);
  }
}

export async function cancelGoogleMeetEvent(eventId: string): Promise<void> {
  const { calendarId } = getGoogleConfig();
  const accessToken = await getGoogleAccessToken();

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    calendarId
  )}/events/${encodeURIComponent(eventId)}?sendUpdates=all`;

  const res = await fetch(url, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errText = await res.text();
    throw new Error(`Google Calendar event cancel failed (${res.status}): ${errText}`);
  }
}
