import './App.css';
import { useEffect, useMemo, useRef, useState } from 'react';

function App() {
  const apiBase = process.env.REACT_APP_API_BASE || '/api';

  const templates = useMemo(
    () => ({
      JAVA:
        'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello World");\n    }\n}\n',
      PYTHON: 'print("Hello World")\n',
      C:
        '#include <stdio.h>\n\nint main() {\n    printf("Hello World\\n");\n    return 0;\n}\n',
      CPP:
        '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    cout << "Hello World" << endl;\n    return 0;\n}\n',
      JAVASCRIPT: 'console.log("Hello World");\n',
    }),
    []
  );

  const languageOptions = [
    { value: 'JAVA', label: 'Java' },
    { value: 'PYTHON', label: 'Python' },
    { value: 'C', label: 'C' },
    { value: 'CPP', label: 'C++' },
    { value: 'JAVASCRIPT', label: 'JavaScript' },
  ];

  const [language, setLanguage] = useState('JAVA');
  const [code, setCode] = useState(templates.JAVA);
  const [input, setInput] = useState('');
  const [submissionId, setSubmissionId] = useState(null);
  const [status, setStatus] = useState('IDLE');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!code.trim()) {
      setCode(templates[language]);
    }
  }, [language, templates]);

  useEffect(() => {
    if (!submissionId || !['PENDING', 'RUNNING'].includes(status)) {
      return undefined;
    }

    const poll = async () => {
      try {
        const response = await fetch(`${apiBase}/submissions/${submissionId}`);
        if (!response.ok) {
          throw new Error(`Status check failed (${response.status})`);
        }
        const data = await response.json();
        setStatus(data.status || 'UNKNOWN');
        setOutput(data.output || '');
      } catch (err) {
        setError(err.message);
      }
    };

    pollRef.current = setInterval(poll, 1500);
    return () => clearInterval(pollRef.current);
  }, [apiBase, submissionId, status]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setOutput('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`${apiBase}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, code, input }),
      });

      if (!response.ok) {
        throw new Error(`Submit failed (${response.status})`);
      }

      const data = await response.json();
      setSubmissionId(data.submissionId || null);
      setStatus(data.status || 'PENDING');
    } catch (err) {
      setError(err.message);
      setStatus('ERROR');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-text">
          <p className="eyebrow">Secure Async Compiler</p>
          <h1>Execute untrusted code safely at scale</h1>
          <p className="subhead">
            Docker-isolated execution, queue-based scheduling, strict time and memory limits.
            Submit code and poll results asynchronously.
          </p>
          <div className="meta-grid">
            <div>
              <span>Languages</span>
              <strong>Java, Python, C, C++, JS</strong>
            </div>
            <div>
              <span>Queue</span>
              <strong>RabbitMQ</strong>
            </div>
            <div>
              <span>Sandbox</span>
              <strong>Docker runners</strong>
            </div>
          </div>
        </div>
        <div className="hero-panel">
          <div className="panel-title">Submission Status</div>
          <div className={`status-pill status-${status.toLowerCase()}`}>
            {status}
          </div>
          <div className="panel-row">
            <span>Submission ID</span>
            <strong>{submissionId || '-'}</strong>
          </div>
          <div className="panel-row">
            <span>Queue</span>
            <strong>Asynchronous</strong>
          </div>
          <div className="panel-row">
            <span>Sandbox</span>
            <strong>Isolated container</strong>
          </div>
          {error && <div className="panel-error">{error}</div>}
        </div>
      </header>

      <main className="workspace">
        <section className="card">
          <div className="card-header">
            <h2>Submit Code</h2>
            <div className="controls">
              <label htmlFor="language">Language</label>
              <select
                id="language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {languageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="ghost"
                onClick={() => setCode(templates[language])}
              >
                Load template
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="form-grid">
            <div>
              <label htmlFor="code">Code</label>
              <textarea
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Write your code here..."
                spellCheck="false"
              />
            </div>
            <div>
              <label htmlFor="input">Input (stdin)</label>
              <textarea
                id="input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Optional input..."
              />
            </div>
            <div className="form-actions">
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit for execution'}
              </button>
            </div>
          </form>
        </section>

        <section className="card output-card">
          <div className="card-header">
            <h2>Output</h2>
            <p>Polling results from the execution queue.</p>
          </div>
          <pre className="output">{output || 'No output yet.'}</pre>
        </section>
      </main>
    </div>
  );
}

export default App;
