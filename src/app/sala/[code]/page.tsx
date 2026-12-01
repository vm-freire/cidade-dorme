import { Suspense } from "react";
import RoomFromParams from "./RoomFromParams";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <RoomFromParams />
    </Suspense>
  );
}
