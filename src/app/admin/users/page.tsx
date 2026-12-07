import React from "react";
import { getTraineesProfiles } from "./actions";
import TraineesManager from "./TraineesManager";

export default async function TraineesAdminPage() {
  const initialProfiles = await getTraineesProfiles();

  return (
    <TraineesManager
      initialProfiles={initialProfiles}
    />
  );
}
