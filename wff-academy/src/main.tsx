import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { Failure, Loading } from './components/Status';
import { AuthProvider, useAuth } from './lib/auth';
import { navigate, parseHash, routes, useRoute, type Route } from './lib/router';
import { Acceso } from './pages/Acceso';
import { Aula } from './pages/Aula';
import { Catalogo } from './pages/Catalogo';
import { Certificados } from './pages/Certificados';
import { Cuenta } from './pages/Cuenta';
import { Curso } from './pages/Curso';
import { MisCursos } from './pages/MisCursos';
import './styles/base.css';
import './styles/navbar.css';
import './styles/catalogo.css';
import './styles/curso.css';
import './styles/aula.css';
import './styles/cuenta.css';
import './styles/footer.css';
import './styles/interior.css';

const TITLES: Record<Route['name'], string> = {
  catalogo: 'Cursos gratuitos con certificado',
  curso: 'Detalle del curso',
  aula: 'Mi clase',
  ingresar: 'Ingresar',
  registro: 'Crear cuenta',
  'mis-cursos': 'Mis cursos',
  certificados: 'Mis certificados',
  cuenta: 'Mi cuenta',
  'no-encontrada': 'Página no encontrada',
};

function Page({ route }: { route: Route }) {
  const { student, checking } = useAuth();
  const needsSession = route.name === 'aula' || route.name === 'mis-cursos' || route.name === 'certificados' || route.name === 'cuenta';
  const redirect = needsSession && !checking && !student;

  useEffect(() => {
    // Si la dirección ya cambió (p. ej. al cerrar sesión), no se fuerza el acceso.
    if (redirect && parseHash(window.location.hash).name === route.name) {
      navigate(routes.ingresar(window.location.hash), true);
    }
  }, [redirect, route.name]);

  if (needsSession && !student) return <Loading label="Comprobando tu sesión…" />;

  switch (route.name) {
    case 'catalogo': return <Catalogo category={route.category} search={route.search} section={route.section} />;
    case 'curso': return <Curso key={route.slug} slug={route.slug} />;
    case 'aula': return <Aula key={`${student!.id}:${route.slug}`} slug={route.slug} />;
    case 'ingresar':
    case 'registro': return <Acceso key={route.name} mode={route.name} back={route.back} />;
    case 'mis-cursos': return <MisCursos key={student!.id} />;
    case 'certificados': return <Certificados key={student!.id} />;
    case 'cuenta': return <Cuenta key={student!.id} />;
    default:
      return (
        <Failure title="Página no encontrada" message="El enlace que abriste no existe en WFF Academy.">
          <a className="btn btn-gradient" href={routes.catalogo}>Ir al inicio</a>
        </Failure>
      );
  }
}

function Root() {
  const route = useRoute();
  useEffect(() => {
    document.title = `${TITLES[route.name]} | WFF Academy`;
    document.body.classList.toggle('route-aula', route.name === 'aula');
    if (!(route.name === 'catalogo' && route.section)) window.scrollTo(0, 0);
  }, [route]);

  return (
    <div className="app">
      <Navbar route={route} />
      <main className="app-main"><Page route={route} /></main>
      {route.name !== 'aula' && <Footer />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><AuthProvider><Root /></AuthProvider><Analytics /></React.StrictMode>,
);
