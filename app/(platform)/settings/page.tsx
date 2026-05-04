import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  OrgSettingsTab,
  MembersTab,
  ApiKeysTab,
  RolesTab,
} from "@/features/settings";

export const metadata: Metadata = {
  title: "Settings",
  description: "Organization, members, roles, and API keys.",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Organization, members, roles, and API keys."
      />

      <Tabs defaultValue="organization" className="space-y-4">
        <TabsList>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="api-keys">API keys</TabsTrigger>
        </TabsList>

        <TabsContent value="organization" className="mt-0">
          <OrgSettingsTab />
        </TabsContent>
        <TabsContent value="members" className="mt-0">
          <MembersTab />
        </TabsContent>
        <TabsContent value="roles" className="mt-0">
          <RolesTab />
        </TabsContent>
        <TabsContent value="api-keys" className="mt-0">
          <ApiKeysTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
