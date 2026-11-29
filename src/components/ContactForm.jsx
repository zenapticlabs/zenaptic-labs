import React, { useState } from "react";

const initialFormData = {
  name: "",
  email: "",
  companyName: "",
  budget: "",
  projectDescription: "",
};

export default function ContactForm() {
  const [formData, setFormData] = useState(initialFormData);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ kind: "", message: "" });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!formData.email || !emailPattern.test(formData.email)) {
      setStatus({ kind: "warning", message: "Please enter a valid email" });
      return;
    }

    setLoading(true);
    setStatus({ kind: "", message: "" });

    try {
      const response = await fetch("/api/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();
      setStatus({
        kind: result.ok ? "success" : "error",
        message: result.message,
      });
      setFormData(initialFormData);
    } catch {
      setStatus({
        kind: "error",
        message: "We encountered an issue on our end. Please try again later. We apologize for the inconvenience.",
      });
      setFormData(initialFormData);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="contact-form" aria-describedby="form-help" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="projectDescription">What is your team still doing by hand?</label>
        <textarea
          id="projectDescription"
          name="projectDescription"
          value={formData.projectDescription}
          onChange={handleChange}
          aria-describedby="description-help"
        />
        <small className="mono" id="description-help">PLAIN ENGLISH IS ENOUGH</small>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="name">Full Name</label>
          <input id="name" name="name" value={formData.name} onChange={handleChange} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={formData.email} onChange={handleChange} autoComplete="email" required />
        </div>
      </div>
      <div className="field">
        <label htmlFor="companyName">Company Name <span className="optional">(optional)</span></label>
        <input id="companyName" name="companyName" value={formData.companyName} onChange={handleChange} autoComplete="organization" />
      </div>
      <div className="field">
        <label htmlFor="budget">Budget <span className="optional">(optional)</span></label>
        <select id="budget" name="budget" value={formData.budget} onChange={handleChange}>
          <option value="">Select if useful</option>
          <option value="Under $10,000">Under $10,000</option>
          <option value="$10,000 - $25,000">$10,000 - $25,000</option>
          <option value="$25,000 - $50,000">$25,000 - $50,000</option>
          <option value="$50,000 - $100,000">$50,000 - $100,000</option>
          <option value="$100,000 - $250,000">$100,000 - $250,000</option>
          <option value="$250,000 - $500,000">$250,000 - $500,000</option>
          <option value="$500,000+">$500,000+</option>
          <option value="Prefer not to say">Prefer not to say</option>
        </select>
      </div>
      <p className="form-help" id="form-help">Budget is optional, and “Prefer not to say” is a real answer.</p>
      <button className="submit-button" type="submit" disabled={loading}>
        {loading ? "Sending…" : "Send message ↗"}
      </button>
      <p className={`form-status ${status.kind}`} role="status" aria-live="polite">{status.message}</p>
    </form>
  );
}
