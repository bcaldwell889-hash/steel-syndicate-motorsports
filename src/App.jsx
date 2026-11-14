
import { Link, BrowserRouter, Routes, Route } from 'react-router-dom';
import { Flag, Wrench, CalendarDays, ArrowRight } from 'lucide-react';
import './App.css';

function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">ARA LIMITED 2WD · CAR #52</div>
          <h1>STEEL SYNDICATE <span>MOTORSPORTS</span></h1>
          <p>
            Building a 2016 Ford Fiesta ST for stage rally.
            Follow the fabrication, engineering, competition,
            and everything it takes to get to the starting line.
          </p>
          <Link to="/build" className="primary-button">
            FOLLOW THE BUILD <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <section className="features">
        <div className="feature">
          <Wrench size={32} />
          <h2>THE BUILD</h2>
          <p>From rallycross to an ARA-ready stage rally car.</p>
        </div>
        <div className="feature">
          <Flag size={32} />
          <h2>COMPETITION</h2>
          <p>Race results, events, and the road ahead.</p>
        </div>
        <div className="feature">
          <CalendarDays size={32} />
          <h2>THE DEADLINE</h2>
          <p>February 15, 2027 — our target completion date.</p>
        </div>
      </section>
    </main>
  );
}

function Build() {
  return (
    <section className="page">
      <h1>THE BUILD</h1>
      <p>Follow the transformation of Fiesta ST #52.</p>
      <Link to="/">Back to Home</Link>
    </section>
  );
}

function BuildHQ() {
  return (
    <section className="page">
      <h1>BUILD HQ</h1>
      <p>Private build management is coming next.</p>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <header className="site-header">
        <Link to="/" className="brand">
          <span className="brand-mark">52</span>
          <span>STEEL SYNDICATE <strong>MOTORSPORTS</strong></span>
        </Link>
        <nav>
          <Link to="/">HOME</Link>
          <Link to="/build">THE BUILD</Link>
          <Link to="/hq">BUILD HQ</Link>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/build" element={<Build />} />
        <Route path="/hq" element={<BuildHQ />} />
      </Routes>

      <footer className="site-footer">
        © {new Date().getFullYear()} Steel Syndicate Motorsports · Car #52
      </footer>
    </BrowserRouter>
  );
}

export default App;
