
const API_BASE_URL = "http://127.0.0.1:8000";

export async function createPassengerRequest(requestData) {
  const response = await fetch(
    `${API_BASE_URL}/passenger-requests/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestData)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Unable to submit ride request."
    );
  }

  return data;
}

export async function getActivePassengerRequest(passengerId) {
  const response = await fetch(
    `${API_BASE_URL}/passenger-requests/passenger/${encodeURIComponent(passengerId)}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Unable to retrieve passenger request."
    );
  }

  return data.request;
}

export async function cancelPassengerRequest(passengerId) {
  const response = await fetch(
    `${API_BASE_URL}/passenger-requests/cancel/${encodeURIComponent(passengerId)}`,
    {
      method: "PATCH"
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Unable to cancel ride request."
    );
  }

  return data;
}
export async function getPassengerJourneys(passengerId) {
  const response = await fetch(
    `${API_BASE_URL}/passenger-requests/history/${encodeURIComponent(passengerId)}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Unable to retrieve journey history.");
  }

  return data.journeys || [];
}
export async function submitPassengerFeedback(
  journeyId,
  passengerId,
  rating,
  comment
) {
  const response = await fetch(
    `${API_BASE_URL}/passenger-requests/feedback/${encodeURIComponent(journeyId)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        passenger_id: passengerId,
        rating,
        comment
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Unable to submit feedback.");
  }

  return data;
}