'use client';

import { useEffect, useState } from 'react';

/* -------------------------------------------------------------------------- */
/* Configuration and shared types                                             */
/* -------------------------------------------------------------------------- */

const API =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

type Scheme = {
  id: string;
  name: string;
  state: string;
  description: string | null;
  source_url: string;
  status: string;
  documents: string[];
  eligibility: Record<string, unknown>;
};

type SourceLink = {
  name: string;
  url: string;
};

type LanguageOption = {
  code: string;
  label: string;
};

const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English' },
  { code: 'as', label: 'অসমীয়া (Assamese)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'brx', label: 'बर’ (Bodo)' },
  { code: 'doi', label: 'डोगरी (Dogri)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ks', label: 'کٲشُر / कॉशुर (Kashmiri)' },
  { code: 'kok', label: 'कोंकणी (Konkani)' },
  { code: 'mai', label: 'मैथिली (Maithili)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'mni', label: 'মেইতেইলোন্ / মণিপুরি (Manipuri)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'ne', label: 'नेपाली (Nepali)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'sa', label: 'संस्कृतम् (Sanskrit)' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)' },
  { code: 'sd', label: 'سنڌي (Sindhi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ur', label: 'اردو (Urdu)' },
];

const TABS = [
  'Assistant',
  'Explore schemes',
  'Eligibility',
  'Documents',
  'About',
] as const;

type TabName = (typeof TABS)[number];

/* -------------------------------------------------------------------------- */
/* Main page                                                                    */
/* -------------------------------------------------------------------------- */

export default function Home() {
  /* Page navigation and language */
  const [tab, setTab] = useState<TabName>('Assistant');
  const [language, setLanguage] = useState('en');

  /* Assistant */
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<SourceLink[]>([]);
  const [consent, setConsent] = useState(false);

  /* Scheme catalog and search */
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [search, setSearch] = useState('');

  /* Eligibility workflow */
  const [eligibilitySchemeId, setEligibilitySchemeId] =
    useState<string | null>(null);

  /* Documents */
  const [fileText, setFileText] = useState('');

  /* Shared request state */
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  /* Load the scheme catalog once when the page mounts. */
  useEffect(() => {
    fetch(`${API}/api/schemes`)
      .then((response) => response.json())
      .then((data: Scheme[]) => setSchemes(data))
      .catch(() => {
        setError('Backend unavailable. Start Docker Compose.');
      });
  }, []);

  /* Send a chat question to the backend. */
  async function ask() {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: question,
          language,
          consent_external_ai: consent,
        }),
      });

      if (!response.ok) {
        throw new Error('Request failed');
      }

      const data = await response.json();

      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch (requestError) {
      setError(String(requestError));
    } finally {
      setLoading(false);
    }
  }

  /* Upload a PDF for text extraction and analysis. */
  async function upload(file: File) {
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API}/api/documents/analyze`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail);
      }

      setFileText(data.extracted_text || data.warning);
    } catch (requestError) {
      setError(String(requestError));
    } finally {
      setLoading(false);
    }
  }

  /* Shared page header. */
  function renderHeader() {
    return (
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 py-5 flex flex-wrap justify-between items-center gap-3">
          <div>
            <div className="font-bold text-2xl text-blue-900">
              🇮🇳 MyScheme{' '}
              <span className="text-teal-600">MyLangAI</span>
            </div>

            <p className="text-sm text-slate-500">
              Government benefits, made easier to understand
            </p>
          </div>

          <select
            aria-label="Choose language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="border rounded-xl p-3"
          >
            {LANGUAGES.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </header>
    );
  }

  /* Introductory banner. */
  function renderHero() {
    return (
      <section className="bg-gradient-to-r from-blue-900 to-teal-700 text-white rounded-3xl p-8 md:p-12 mb-8">
        <div className="text-sm uppercase tracking-widest opacity-80">
          Citizen-first digital assistance
        </div>

        <h1 className="text-3xl md:text-5xl font-bold mt-3 max-w-2xl">
          Find government schemes that matter to you.
        </h1>

        <p className="mt-4 text-blue-100 max-w-xl">
          Ask questions in your preferred language, explore official sources,
          and understand eligibility requirements.
        </p>

        <p className="text-xs mt-5 text-blue-100">
          Development preview · Not an official government website
        </p>
      </section>
    );
  }

  /* Tab navigation. */
  function renderNavigation() {
    return (
      <nav
        aria-label="Sections"
        className="flex gap-2 overflow-x-auto pb-4"
      >
        {TABS.map((tabName) => (
          <button
            key={tabName}
            onClick={() => setTab(tabName)}
            className={
              'px-5 py-3 rounded-xl whitespace-nowrap font-semibold ' +
              (tab === tabName
                ? 'bg-blue-900 text-white'
                : 'bg-white text-slate-600 border')
            }
          >
            {tabName}
          </button>
        ))}
      </nav>
    );
  }

  /* Assistant tab. */
  function renderAssistant() {
    const isRightToLeft = ['ur', 'sd', 'ks'].includes(language);

    return (
      <section className="bg-white rounded-2xl p-6 shadow-sm">
        <h2 className="text-2xl font-bold">Ask MyLangAI</h2>

        <p className="text-slate-500 mt-2 mb-5">
          Example: I am a farmer in Karnataka. Which schemes can I apply for?
        </p>

        <textarea
          dir={isRightToLeft ? 'rtl' : 'auto'}
          aria-label="Your question"
          className="border rounded-xl w-full p-4 min-h-32"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Type your question here..."
        />

        <label className="flex gap-3 my-4 text-sm">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />

          I consent to sending my question and retrieved scheme evidence to
          the configured external AI provider.
        </label>

        <button
          disabled={loading || !question.trim()}
          onClick={ask}
          className="bg-blue-800 disabled:opacity-40 text-white rounded-xl px-7 py-3"
        >
          {loading ? 'Thinking...' : 'Ask assistant'}
        </button>

        {answer && (
          <article
            className="mt-6 p-5 bg-blue-50 rounded-xl"
            dir="auto"
          >
            <h3 className="font-bold mb-2">Response</h3>

            <p className="whitespace-pre-wrap">{answer}</p>

            {sources.map((source) => (
              <p key={source.url} className="mt-3">
                <a
                  className="underline text-blue-700"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.name} — official source
                </a>
              </p>
            ))}
          </article>
        )}
      </section>
    );
  }

  /* Scheme catalog tab. */
  function renderSchemeCatalog() {
    const matchingSchemes = schemes.filter((scheme) =>
      scheme.name.toLowerCase().includes(search.toLowerCase()),
    );

    if (matchingSchemes.length === 0) {
      return (
        <section>
          <SchemeSearchInput value={search} onChange={setSearch} />

          <div className="bg-white p-8 rounded-xl">
            No scheme records yet. An administrator must add and verify
            official sources.
          </div>
        </section>
      );
    }

    return (
      <section>
        <SchemeSearchInput value={search} onChange={setSearch} />

        <div className="grid md:grid-cols-2 gap-4">
          {matchingSchemes.map((scheme) => (
            <article key={scheme.id} className="bg-white p-6 rounded-xl">
              <h3 className="font-bold text-xl">{scheme.name}</h3>

              <p className="text-slate-500">
                {scheme.state} · {scheme.status}
              </p>

              <p className="my-3">{scheme.description}</p>

              <a
                className="text-blue-700 underline"
                href={scheme.source_url}
                target="_blank"
                rel="noreferrer"
              >
                Official source
              </a>
            </article>
          ))}
        </div>
      </section>
    );
  }

  /* Eligibility tab. */
  function renderEligibility() {
    return (
      <section
        className="bg-white p-6 rounded-xl"
        id="eligibility-workflow"
      >
        <h2 className="text-2xl font-bold">Eligibility checker</h2>

        <p className="mt-3 text-slate-600">
          Only verified structured eligibility rules can support
          assessments. Browse available schemes first; the final decision
          belongs to the government authority.
        </p>
      </section>
    );
  }

  /* Documents tab. */
  function renderDocuments() {
    return (
      <section className="bg-white p-6 rounded-xl">
        <h2 className="text-2xl font-bold">Analyze a notification</h2>

        <p className="my-3 text-slate-500">
          Upload a text-based PDF (max 5 MB). Do not upload Aadhaar or
          sensitive personal documents.
        </p>

        <input
          aria-label="Upload PDF"
          type="file"
          accept="application/pdf"
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) {
              void upload(file);
            }
          }}
        />

        {fileText && (
          <pre className="mt-5 p-4 bg-slate-100 rounded-xl whitespace-pre-wrap max-h-96 overflow-auto">
            {fileText}
          </pre>
        )}
      </section>
    );
  }

  /* About tab. */
  function renderAbout() {
    return (
      <section className="bg-white p-6 rounded-xl">
        <h2 className="text-2xl font-bold">About this project</h2>

        <p className="mt-4">
          MyScheme MyLangAI is an independent demonstration of a
          multilingual government-scheme information assistant. It is not
          affiliated with the Government of India. Always verify
          information on official government portals.
        </p>

        <p className="mt-3">
          Privacy: questions are sent to an external AI provider only with
          explicit consent. Avoid entering personal identification numbers
          or sensitive information.
        </p>
      </section>
    );
  }

  /* Render the selected tab. */
  function renderCurrentTab() {
    switch (tab) {
      case 'Assistant':
        return renderAssistant();

      case 'Explore schemes':
        return renderSchemeCatalog();

      case 'Eligibility':
        return renderEligibility();

      case 'Documents':
        return renderDocuments();

      case 'About':
        return renderAbout();

      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen">
      {renderHeader()}

      <main className="max-w-6xl mx-auto px-5 py-10">
        {renderHero()}
        {renderNavigation()}

        {error && (
          <div role="alert" className="bg-red-50 text-red-800 p-4 rounded-xl my-4">
            {error}
          </div>
        )}

        {renderCurrentTab()}
      </main>

      <footer className="text-center text-sm text-slate-500 p-8">
        MyScheme MyLangAI · Independent development project · Government
        decisions are authoritative
      </footer>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Small reusable UI components                                                */
/* -------------------------------------------------------------------------- */

function SchemeSearchInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      aria-label="Search schemes"
      placeholder="Search schemes..."
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="border p-4 rounded-xl w-full mb-5"
    />
  );
}

function SelectedSchemeEligibility({
  schemes,
  schemeId,
  language,
  onBack,
}: {
  schemes: Scheme[];
  schemeId: string;
  language: string;
  onBack: () => void;
}) {
  const scheme = schemes.find((item) => item.id === schemeId);

  function scrollToEligibility() {
    window.requestAnimationFrame(() => {
      document
        .getElementById('eligibility-workflow')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
  }

  function handleBack() {
    onBack();
    scrollToEligibility();
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        className="border border-blue-800 text-blue-800 bg-white rounded-lg px-5 py-3 mb-5 font-semibold"
        onClick={handleBack}
      >
        {language === 'kn'
          ? '← ಯೋಜನೆಗಳ ಪಟ್ಟಿಗೆ ಹಿಂತಿರುಗಿ'
          : '← Back to matching schemes'}
      </button>

      {schemeId === 'ka-gruha-lakshmi' ? (
        <GruhaLakshmiChecker language={language} />
      ) : schemeId === 'ka-gruha-jyothi' ? (
        <GruhaJyothiChecker language={language} />
      ) : SCREENERS[schemeId] ? (
        <VerifiedScreening
          key={schemeId}
          schemeId={schemeId}
          language={language}
        />
      ) : scheme ? (
        <section
          className="border rounded-xl p-5 mt-5"
          aria-live="polite"
        >
          <h3 className="font-bold text-xl">
            {scheme.name} —{' '}
            {language === 'kn' ? 'ಅರ್ಹತೆ ಪರಿಶೀಲನೆ' : 'Eligibility screening'}
          </h3>

          {scheme.status === 'verified' &&
          Object.keys(scheme.eligibility || {}).length > 0 ? (
            <Eligibility key={scheme.id} scheme={scheme} />
          ) : (
            <>
              <p className="text-amber-800 mt-2">
                {language === 'kn'
                  ? 'ಈ ಯೋಜನೆಯ ಅಧಿಕೃತ ಅರ್ಹತಾ ನಿಯಮಗಳ ಪರಿಶೀಲನೆ ಇನ್ನೂ ಬಾಕಿ ಇದೆ. ಅರ್ಹತೆ ನಿರ್ಧರಿಸಲಾಗಿಲ್ಲ.'
                  : 'Eligibility checker coming soon. Official eligibility rules for this scheme have not yet been reviewed. Eligibility is not determined.'}
              </p>

              <a
                href={scheme.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-3 text-blue-800 underline"
              >
                {language === 'kn'
                  ? 'ಸರ್ಕಾರಿ ಮೂಲ ಮಾಹಿತಿ ತೆರೆಯಿರಿ ↗'
                  : 'View government source ↗'}
              </a>
            </>
          )}
        </section>
      ) : (
        <p className="text-sm text-slate-600 mt-5">
          {language === 'kn'
            ? 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಲು ಮೇಲಿನ ಫಲಿತಾಂಶಗಳಿಂದ ಒಂದು ಯೋಜನೆಯನ್ನು ಆರಿಸಿ.'
            : 'Select a scheme from the results above to view its eligibility checker.'}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Generic scheme eligibility form                                             */
/* -------------------------------------------------------------------------- */

function Eligibility({ scheme }: { scheme: Scheme }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState('');

  async function checkEligibility() {
    const response = await fetch(`${API}/api/eligibility/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        scheme_id: scheme.id,
        answers,
      }),
    });

    setResult(JSON.stringify(await response.json()));
  }

  return (
    <div className="border rounded-xl p-5 mt-5">
      <h3 className="font-bold">{scheme.name}</h3>

      {Object.keys(scheme.eligibility).map((fieldName) => (
        <label className="block my-3" key={fieldName}>
          {fieldName}

          <input
            className="border p-2 rounded-lg block w-full"
            value={answers[fieldName] || ''}
            onChange={(event) => {
              setAnswers({
                ...answers,
                [fieldName]: event.target.value,
              });
            }}
          />
        </label>
      ))}

      <button
        className="bg-blue-800 text-white rounded-lg p-3"
        onClick={checkEligibility}
      >
        Check eligibility
      </button>

      <p className="mt-3">{result}</p>
    </div>
  );
}
