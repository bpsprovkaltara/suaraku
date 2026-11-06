import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/presentation/components/ui/alert";
import { Badge } from "@/presentation/components/ui/badge";
import { Button } from "@/presentation/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";
import { KpiCard } from "@/presentation/components/ui/kpi-card";
import { Ticket } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Suaraku — BPS Kaltara
        </h1>
        <p className="text-sm text-muted-foreground">
          Scaffold awal. Halaman ini hanya membuktikan integrasi design system.
        </p>
      </header>

      <Alert variant="info" showIcon>
        <AlertTitle>Setup design system berhasil</AlertTitle>
        <AlertDescription>
          Komponen di bawah dirender dari salinan registry BPS di{" "}
          <code>src/presentation/components/ui</code>.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KpiCard
          title="Tiket Aktif"
          value="12"
          helper="contoh data seed"
          icon={<Ticket className="size-5" />}
        />
        <Card>
          <CardHeader>
            <CardTitle>Komponen DS</CardTitle>
            <CardDescription>Button, Badge, Card, Alert, KpiCard</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button>Tombol Utama</Button>
            <Button variant="secondary">Sekunder</Button>
            <Badge>Baru</Badge>
            <Badge variant="secondary">Diproses</Badge>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
