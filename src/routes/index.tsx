import { createFileRoute } from "@tanstack/react-router";
import { PartyApp } from "@/components/party/app";

export const Route = createFileRoute("/")({ component: PartyApp });
