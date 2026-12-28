import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "./components/ProtectedRoute";
import { PublicShell } from "./components/PublicShell";
import Inicio from "./pages/inicio";
import NotFound from "./pages/NotFound";
import { SectionGate } from "./components/SectionGate";

// Las páginas se cargan bajo demanda: la portada llega rápido y el panel de administración no pesa en el sitio público.
const Admin = lazy(() => import("./pages/Admin"));
const Articulo = lazy(() => import("./pages/Articulo"));
const Cienciaeinnovacion = lazy(() => import("./pages/cienciaeinnovacion"));
const Comunicaciones = lazy(() => import("./pages/comunicaciones"));
const Educacionycultura = lazy(() => import("./pages/educacionycultura"));
const EmpoderamientoFemenino = lazy(() => import("./pages/empoderamientoFemenino"));
const Hitos = lazy(() => import("./pages/Hitos"));
const HitoDetalle = lazy(() => import("./pages/HitoDetalle"));
const VoluntariosDestacados = lazy(() => import("./pages/VoluntariosDestacados"));
const VoluntarioDetalle = lazy(() => import("./pages/VoluntarioDetalle"));
const LoginAdmin = lazy(() => import("./pages/LoginAdmin"));
const Nosotros = lazy(() => import("./pages/nosotros"));
const Politicasygobernanza = lazy(() => import("./pages/politicasygobernanza"));
const Relacionamiento = lazy(() => import("./pages/relacionamiento"));
const Voces = lazy(() => import("./pages/Voces"));
const EnviarArticulo = lazy(() => import("./pages/EnviarArticulo"));

// Muro se carga bajo demanda para no aumentar el peso del sitio principal.
const Muro = lazy(() => import("./pages/Muro"));
const MuroDetalle = lazy(() => import("./pages/MuroDetalle"));
const MuroEnviar = lazy(() => import("./pages/MuroEnviar"));
const MuroMiReflexion = lazy(() => import("./pages/MuroMiReflexion"));
const Creditos = lazy(() => import("./pages/Creditos"));
const Certificados = lazy(() => import("./pages/Certificados"));

function PageFallback() {
  return <p className="page-status" role="status">Cargando…</p>;
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<PublicShell />}>
          <Route index element={<Inicio />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/cienciaeinnovacion" element={<Cienciaeinnovacion />} />
          <Route path="/educacionycultura" element={<Educacionycultura />} />
          <Route path="/politicasygobernanza" element={<Politicasygobernanza />} />
          <Route path="/comunicaciones" element={<Comunicaciones />} />
          <Route path="/relacionamiento" element={<Relacionamiento />} />
          <Route path="/empoderamiento-femenino" element={<EmpoderamientoFemenino />} />
          <Route element={<SectionGate name="voces" />}>
            <Route path="/voces" element={<Voces />} />
            <Route path="/voces/enviar" element={<EnviarArticulo />} />
            <Route path="/voces/:slug" element={<Articulo />} />
          </Route>
          <Route element={<SectionGate name="muro" />}>
            <Route path="/muro" element={<Muro />} />
            <Route path="/muro/enviar" element={<MuroEnviar />} />
            <Route path="/muro/mi-reflexion/:token" element={<MuroMiReflexion />} />
            <Route path="/muro/:slug" element={<MuroDetalle />} />
          </Route>
          <Route element={<SectionGate name="hitos" />}>
            <Route path="/hitos" element={<Hitos />} />
            <Route path="/hitos/:slug" element={<HitoDetalle />} />
          </Route>
          <Route element={<SectionGate name="voluntarios" />}>
            <Route path="/voluntarios-destacados" element={<VoluntariosDestacados />} />
            <Route path="/voluntarios-destacados/:slug" element={<VoluntarioDetalle />} />
          </Route>
          <Route path="/creditos" element={<Creditos />} />
          <Route path="/certificados" element={<Certificados />} />
          <Route path="/certificados/validar" element={<Certificados />} />
          <Route path="/certificados/validar/:codigo" element={<Certificados />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/certificados"
          element={
            <ProtectedRoute>
              <Admin />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/academy"
          element={
            <ProtectedRoute>
              <Admin />
            </ProtectedRoute>
          }
        />

        <Route path="/loginadmin" element={<LoginAdmin />} />

        <Route path="/Admin" element={<Navigate to="/admin" replace />} />
        <Route path="/LoginAdmin" element={<Navigate to="/loginadmin" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
