import { useEffect, useMemo, useState } from 'react';

const DEFAULT_MONTH = new Date().toLocaleString('en-US', {
  month: 'long',
  year: 'numeric',
});
const DEFAULT_PAY_DATE = new Date().toLocaleDateString('en-US', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const createId = () => Math.random().toString(36).slice(2, 10);

const createItem = (label, locked) => ({
  id: createId(),
  label,
  amount: '',
  locked,
});

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const formatAmount = (value) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);

const toTwoDigits = (num) => {
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
  ];
  const teens = [
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  if (num < 10) return ones[num];
  if (num < 20) return teens[num - 10];
  const tenPart = tens[Math.floor(num / 10)];
  const onePart = ones[num % 10];
  return onePart ? `${tenPart} ${onePart}` : tenPart;
};

const toThreeDigits = (num) => {
  if (num < 100) return toTwoDigits(num);
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
  ];
  const hundredPart = `${ones[Math.floor(num / 100)]} Hundred`;
  const remainder = num % 100;
  const remainderPart = remainder ? ` ${toTwoDigits(remainder)}` : '';
  return `${hundredPart}${remainderPart}`;
};

const numberToWords = (num) => {
  if (!num) return 'Zero';
  if (num < 0) return `Minus ${numberToWords(Math.abs(num))}`;

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remainder = num % 1000;

  const parts = [];
  if (crore) parts.push(`${toThreeDigits(crore)} Crore`);
  if (lakh) parts.push(`${toThreeDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${toThreeDigits(thousand)} Thousand`);
  if (remainder) parts.push(toThreeDigits(remainder));

  return parts.join(' ').trim();
};
const defaultEarnings = [createItem('Basic', true), createItem('House Rent Allowance', true)];

const defaultDeductions = [createItem('Income Tax', true), createItem('Provident Fund', true)];

const faqItems = [
  {
    question: 'What is the Payslip Generator tool?',
    answer:
      'The Payslip Generator is a free tool developed by Zoho to help organisations create and share payslips ' +
      'with their employees. Employers can simply add the relevant components of an employee\'s salary to an ' +
      'existing template and create a payslip.',
  },
  {
    question: 'Are the payslips generated using Payslip Generator statutory-compliant?',
    answer:
      'Yes. According to the statutory compliance terms in India, a payslip must contain: Organisation\'s ' +
      'information, Employee\'s basic information, Pay Period, Gross pay, Salary components, Deductions, Net Pay, ' +
      'Payment Date.',
  },
  {
    question: 'Do I need to install any software to generate the payslips?',
    answer:
      'No, you need not install any software to generate a payslip. This is a completely free, cloud-based tool ' +
      'to create and share payslips with your employees.',
  },
  {
    question: 'Is it possible to hide certain components in the payslip?',
    answer:
      'No, there is no option to hide a salary component in the payslip. However, you can choose the specific ' +
      'components you want to add to the payslip or delete the components that you want to hide before you ' +
      'generate the payslip.',
  },
  {
    question: 'Can I generate payslips for multiple pay periods at a time with the same components?',
    answer:
      'No, you cannot generate payslips for multiple pay periods. You need to add the components individually ' +
      'for each pay period and download payslips separately.',
  },
  {
    question: 'How do I get help to use the Payslip Generator tool?',
    answer:
      'If you need any assistance in using the payslip generator tool, drop us an email at support@zohopayroll.com. ' +
      'We will reach out to you and help you with your queries.',
  },
  {
    question: 'Are the data entered in Payslip Generator secure?',
    answer:
      'Yes, your data will be secure as Zoho follows a No-Adjunct Surveillance policy. The data you enter will ' +
      'not be stored anywhere and will not be shared with any third parties.',
  },
];
function App() {
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [month, setMonth] = useState(DEFAULT_MONTH);
  const [company, setCompany] = useState({
    name: '',
    address: '',
    city: '',
    country: 'India',
  });
  const [employee, setEmployee] = useState({
    name: '',
    employeeId: '',
    payPeriod: DEFAULT_MONTH,
    paidDays: '',
    lossOfPayDays: '0',
    payDate: DEFAULT_PAY_DATE,
  });
  const [customFields, setCustomFields] = useState([]);
  const [earnings, setEarnings] = useState(defaultEarnings);
  const [deductions, setDeductions] = useState(defaultDeductions);
  const [errors, setErrors] = useState('');
  const [success, setSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeFaq, setActiveFaq] = useState(null);
  const [activeComponent, setActiveComponent] = useState('earnings');

  const grossEarnings = useMemo(
    () => earnings.reduce((sum, item) => sum + toNumber(item.amount), 0),
    [earnings],
  );
  const totalDeductions = useMemo(
    () => deductions.reduce((sum, item) => sum + toNumber(item.amount), 0),
    [deductions],
  );
  const netPay = useMemo(
    () => Math.max(grossEarnings - totalDeductions, 0),
    [grossEarnings, totalDeductions],
  );
  const amountInWords = useMemo(() => numberToWords(Math.round(netPay)), [netPay]);

  const totals = useMemo(
    () => ({
      grossEarnings,
      totalDeductions,
      netPay,
      amountInWords,
    }),
    [grossEarnings, totalDeductions, netPay, amountInWords],
  );

  const loadEmployees = async () => {
    try {
      const response = await fetch('/api/employees');
      if (!response.ok) return;
      const data = await response.json();
      setEmployees(data);
    } catch {
      setEmployees([]);
    }
  };

  const loadHistory = async () => {
    try {
      const response = await fetch('/api/payslips');
      if (!response.ok) return;
      const data = await response.json();
      setHistory(data);
    } catch {
      setHistory([]);
    }
  };

  useEffect(() => {
    loadEmployees();
    loadHistory();
  }, []);
  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors('Please upload the Logo in a supported image format.');
      return;
    }

    if (file.size > 1024 * 1024) {
      setErrors('Uploading Logo size should be less than 1MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLogoDataUrl(reader.result?.toString() || '');
      setErrors('');
    };
    reader.readAsDataURL(file);
  };

  const updateCompany = (key, value) => {
    setCompany((prev) => ({ ...prev, [key]: value }));
  };

  const updateEmployee = (key, value) => {
    setEmployee((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (items, setItems, id, key, value) => {
    setItems(items.map((item) => (item.id === id ? { ...item, [key]: value } : item)));
  };

  const addItem = (items, setItems) => {
    setItems([...items, createItem('', false)]);
  };

  const removeItem = (items, setItems, id) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const addCustomField = () => {
    setCustomFields((prev) => [...prev, { id: createId(), label: '', value: '' }]);
  };

  const updateCustomField = (id, key, value) => {
    setCustomFields((prev) =>
      prev.map((field) => (field.id === id ? { ...field, [key]: value } : field)),
    );
  };

  const removeCustomField = (id) => {
    setCustomFields((prev) => prev.filter((field) => field.id !== id));
  };

  const handleGenerate = async () => {
    setErrors('');
    setSuccess('');

    if (!company.name.trim()) {
      setErrors('Please enter the company name.');
      return;
    }
    if (!employee.name.trim()) {
      setErrors('Please enter the employee name.');
      return;
    }
    if (!employee.employeeId.trim()) {
      setErrors('Please enter the employee ID.');
      return;
    }

    const payload = {
      employeeId: employee.employeeId,
      month,
      company,
      employee: { ...employee, customFields },
      earnings,
      deductions,
      totals,
      logoDataUrl,
    };

    setPreviewData(payload);

    try {
      setIsSaving(true);
      const response = await fetch('/api/payslips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setErrors(errorData.error || 'Unable to save payslip.');
        return;
      }

      setSuccess('Payslip saved locally.');
      await loadHistory();
      await loadEmployees();

      setTimeout(() => {
        document.getElementById('payslip-preview')?.scrollIntoView({ behavior: 'smooth' });
      }, 0);
    } catch {
      setErrors('Unable to save payslip.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setLogoDataUrl('');
    setMonth(DEFAULT_MONTH);
    setCompany({ name: '', address: '', city: '', country: 'India' });
    setEmployee({
      name: '',
      employeeId: '',
      payPeriod: DEFAULT_MONTH,
      paidDays: '',
      lossOfPayDays: '0',
      payDate: DEFAULT_PAY_DATE,
    });
    setCustomFields([]);
    setEarnings(defaultEarnings.map((item) => ({ ...item, amount: '' })));
    setDeductions(defaultDeductions.map((item) => ({ ...item, amount: '' })));
    setErrors('');
    setSuccess('');
    setPreviewData(null);
  };

  const loadPayslip = async (id) => {
    try {
      const response = await fetch(`/api/payslips/${id}`);
      if (!response.ok) return;
      const data = await response.json();
      if (!data) return;

      setLogoDataUrl(data.logoDataUrl || '');
      setMonth(data.month || DEFAULT_MONTH);
      setCompany(data.company || { name: '', address: '', city: '', country: 'India' });
      setEmployee({
        ...(data.employee || {}),
        customFields: data.employee?.customFields || [],
      });
      setCustomFields(data.employee?.customFields || []);
      setEarnings(data.earnings || defaultEarnings);
      setDeductions(data.deductions || defaultDeductions);
      setPreviewData({
        ...data,
        totals: data.totals || totals,
        logoDataUrl: data.logoDataUrl || '',
      });

      setTimeout(() => {
        document.getElementById('payslip-preview')?.scrollIntoView({ behavior: 'smooth' });
      }, 0);
    } catch {
      return;
    }
  };
  return (
    <div className="page">
      <header className="top-band">
        <div className="top-band-left">
          <div className="menu-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="logo-text">
            <div className="zoho-mark">
              <span className="box red">Z</span>
              <span className="box blue">O</span>
              <span className="box green">H</span>
              <span className="box yellow">O</span>
            </div>
          </div>
          <div className="top-band-title">
            <span>Free Payslip Generator</span>
            <small className="powered-by">by Zoho Payroll</small>
          </div>
        </div>
        <div className="top-band-actions">
          <a className="check-zoho" href="https://www.zoho.com/in/payroll" target="_blank" rel="noreferrer">
            Check out Zoho Payroll
          </a>
          <a className="cta" href="https://www.zoho.com/in/payroll" target="_blank" rel="noreferrer">
            SIGN UP. IT'S FREE!
          </a>
        </div>
      </header>

      <main>
        <div className="bg-styles" />
        <section className="hero-section">
          <div className="calculator-container">
            <div className="application-header">
              <h1 className="application-title">Free Payslip Generator</h1>
              <p className="header-discription">
                With Zoho Payroll, create top-notch payslips for your employees right away! Easy to use and
                customisable, this free tool will make payroll smoother for you.
              </p>
            </div>

            <div className="input-form-container payslip-generator">
              {errors ? (
                <div className="error-msg">
                  <span>{errors}</span>
                </div>
              ) : null}
              {success ? (
                <div className="success-msg">
                  <span>{success}</span>
                </div>
              ) : null}
              <div className="details-row">
                <div className="upload-logo-section">
                  <label className={`add-logo ${logoDataUrl ? 'uploaded' : ''}`}>
                    <input type="file" accept="image/*" onChange={handleLogoChange} />
                    <span className="add-logo-label">
                      <span className="upload-symbol">^</span>
                      <div>Upload</div>
                    </span>
                    <div
                      className="display-image"
                      style={{ backgroundImage: logoDataUrl ? `url(${logoDataUrl})` : 'none' }}
                    />
                  </label>
                  <div className="upload-section-note">
                    <div>Upload Logo</div>
                    <small>240 x 240 pixels @ 72 DPI,</small>
                    <small>Maximum size of 1MB.</small>
                  </div>
                </div>
                <div className="payslip-month-box">
                  <div className="payslip-month">Payslip For the Month</div>
                  <input
                    className="pay-period"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                    placeholder="Eg: April 2022"
                  />
                </div>
              </div>
              <div className="company-details">
                <input
                  className="company-name"
                  placeholder="Company Name*"
                  value={company.name}
                  onChange={(event) => updateCompany('name', event.target.value)}
                />
                <input
                  className="company-address"
                  placeholder="Company Address"
                  value={company.address}
                  onChange={(event) => updateCompany('address', event.target.value)}
                />
                <input
                  className="city-pincode"
                  placeholder="City, Pincode"
                  value={company.city}
                  onChange={(event) => updateCompany('city', event.target.value)}
                />
                <input
                  className="country"
                  placeholder="Country"
                  value={company.country}
                  onChange={(event) => updateCompany('country', event.target.value)}
                />
              </div>

              <div className="payslip-details">
                <div className="section-header">
                  Employee Pay Summary <span className="mandate">*</span>
                </div>
                <div className="employee-details">
                  <div className="detail-item">
                    <span className="detail-label">Employee Name</span>
                    <span className="detail-colon">:</span>
                    <input
                      value={employee.name}
                      onChange={(event) => updateEmployee('name', event.target.value)}
                      placeholder="Eg: Meera Krishnan"
                    />
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Employee ID</span>
                    <span className="detail-colon">:</span>
                    <input
                      value={employee.employeeId}
                      onChange={(event) => updateEmployee('employeeId', event.target.value)}
                      placeholder="Eg: 1234"
                      list="employee-ids"
                    />
                    <datalist id="employee-ids">
                      {employees.map((emp) => (
                        <option key={emp.employeeId} value={emp.employeeId}>
                          {emp.name}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Pay Period</span>
                    <span className="detail-colon">:</span>
                    <input
                      value={employee.payPeriod}
                      onChange={(event) => updateEmployee('payPeriod', event.target.value)}
                      placeholder="Eg: April 2022"
                    />
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Paid Days</span>
                    <span className="detail-colon">:</span>
                    <input
                      type="number"
                      value={employee.paidDays}
                      onChange={(event) => updateEmployee('paidDays', event.target.value)}
                      placeholder="Eg: 22"
                    />
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Loss of Pay Days</span>
                    <span className="detail-colon">:</span>
                    <input
                      type="number"
                      value={employee.lossOfPayDays}
                      onChange={(event) => updateEmployee('lossOfPayDays', event.target.value)}
                      placeholder="Eg: 0"
                    />
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Pay Date</span>
                    <span className="detail-colon">:</span>
                    <input
                      value={employee.payDate}
                      onChange={(event) => updateEmployee('payDate', event.target.value)}
                      placeholder="Eg: Apr 05 2022"
                    />
                  </div>
                  {customFields.map((field) => (
                    <div className="detail-item custom-field" key={field.id}>
                      <input
                        className="custom-field-name"
                        value={field.label}
                        onChange={(event) => updateCustomField(field.id, 'label', event.target.value)}
                        placeholder="Custom Field"
                      />
                      <span className="detail-colon">:</span>
                      <input
                        value={field.value}
                        onChange={(event) => updateCustomField(field.id, 'value', event.target.value)}
                        placeholder="Value"
                      />
                      <button
                        className="remove-inline"
                        type="button"
                        onClick={() => removeCustomField(field.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <div className="add-custom-fields">
                  <span onClick={addCustomField} role="button" tabIndex={0}>
                    + Add another field
                  </span>
                </div>
              </div>
              <div className="income-details">
                <div className="section-header">
                  Income Details <span className="mandate">*</span>
                </div>
                <div className="salary-components-table">
                  <table className="t-earning">
                    <thead>
                      <tr>
                        <th>Earnings</th>
                        <th>Amount</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {earnings.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <input
                              className="form-control"
                              value={item.label}
                              readOnly={item.locked}
                              onChange={(event) =>
                                updateItem(earnings, setEarnings, item.id, 'label', event.target.value)
                              }
                              placeholder="Earning"
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              value={item.amount}
                              onChange={(event) =>
                                updateItem(earnings, setEarnings, item.id, 'amount', event.target.value)
                              }
                              placeholder="0"
                            />
                          </td>
                          <td>
                            {!item.locked ? (
                              <button
                                className="remove-btn"
                                type="button"
                                onClick={() => removeItem(earnings, setEarnings, item.id)}
                              >
                                x
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan="3" className="add-line">
                          <span onClick={() => addItem(earnings, setEarnings)} role="button" tabIndex={0}>
                            + Add Earnings
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <table className="t-deduction">
                    <thead>
                      <tr>
                        <th>Deductions</th>
                        <th>Amount</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {deductions.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <input
                              className="form-control"
                              value={item.label}
                              readOnly={item.locked}
                              onChange={(event) =>
                                updateItem(deductions, setDeductions, item.id, 'label', event.target.value)
                              }
                              placeholder="Deduction"
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              value={item.amount}
                              onChange={(event) =>
                                updateItem(deductions, setDeductions, item.id, 'amount', event.target.value)
                              }
                              placeholder="0"
                            />
                          </td>
                          <td>
                            {!item.locked ? (
                              <button
                                className="remove-btn"
                                type="button"
                                onClick={() => removeItem(deductions, setDeductions, item.id)}
                              >
                                x
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan="3" className="add-line">
                          <span onClick={() => addItem(deductions, setDeductions)} role="button" tabIndex={0}>
                            + Add Deductions
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="footer-table">
                  <table>
                    <tbody>
                      <tr>
                        <td>Gross Earnings</td>
                        <td className="amount">Rs. {formatAmount(grossEarnings)}</td>
                      </tr>
                      <tr>
                        <td>Total Deductions</td>
                        <td className="amount">Rs. {formatAmount(totalDeductions)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="net-pay">
                  <table>
                    <tbody>
                      <tr>
                        <td>
                          <div className="net-title">Total Net Payable</div>
                          <div className="help-text">Gross Earnings - Total Deductions</div>
                        </td>
                        <td className="amount">Rs. {formatAmount(netPay)}</td>
                      </tr>
                      <tr>
                        <td colSpan="2" className="amount-in-words">
                          Amount in words : <span className="text-semibold">{amountInWords} only</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="generate-payslip">
                <button className="button button-primary" type="button" onClick={handleGenerate} disabled={isSaving}>
                  Generate Payslip
                </button>
                <button className="button button-secondary" type="button" onClick={handleReset}>
                  Reset
                </button>
              </div>
            </div>
          </div>
        </section>
        {previewData ? (
          <section className="payslip-preview-section show" id="payslip-preview">
            <div className="preview-header">
              <h2 className="preview-title">Payslip Preview</h2>
              <div className="preview-actions">
                <button className="button button-primary" type="button" onClick={handleGenerate}>
                  Save Another Copy
                </button>
              </div>
            </div>
            <div className="preview-card">
              <div className="preview-top">
                <div className="preview-logo" style={{ backgroundImage: `url(${logoDataUrl})` }} />
                <div>
                  <div className="preview-company">{company.name || 'Company Name'}</div>
                  <div className="preview-address">
                    {company.address || 'Company Address'}
                    <br />
                    {company.city || 'City, Pincode'}
                    <br />
                    {company.country || 'Country'}
                  </div>
                </div>
                <div className="preview-month">
                  <div>Payslip For the Month</div>
                  <strong>{month}</strong>
                </div>
              </div>

              <div className="preview-section">
                <div className="preview-grid">
                  <div>
                    <span>Employee Name</span>
                    <strong>{employee.name || 'Employee Name'}</strong>
                  </div>
                  <div>
                    <span>Employee ID</span>
                    <strong>{employee.employeeId || 'Employee ID'}</strong>
                  </div>
                  <div>
                    <span>Pay Period</span>
                    <strong>{employee.payPeriod || 'Pay Period'}</strong>
                  </div>
                  <div>
                    <span>Paid Days</span>
                    <strong>{employee.paidDays || '0'}</strong>
                  </div>
                  <div>
                    <span>Loss of Pay Days</span>
                    <strong>{employee.lossOfPayDays || '0'}</strong>
                  </div>
                  <div>
                    <span>Pay Date</span>
                    <strong>{employee.payDate || 'Pay Date'}</strong>
                  </div>
                </div>

                {customFields.length ? (
                  <div className="preview-custom">
                    {customFields.map((field) => (
                      <div key={field.id}>
                        <span>{field.label || 'Custom Field'}</span>
                        <strong>{field.value || 'Value'}</strong>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="preview-section">
                <div className="preview-tables">
                  <div>
                    <h4>Earnings</h4>
                    <table>
                      <tbody>
                        {earnings.map((item) => (
                          <tr key={item.id}>
                            <td>{item.label}</td>
                            <td>Rs. {formatAmount(toNumber(item.amount))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <h4>Deductions</h4>
                    <table>
                      <tbody>
                        {deductions.map((item) => (
                          <tr key={item.id}>
                            <td>{item.label}</td>
                            <td>Rs. {formatAmount(toNumber(item.amount))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="preview-summary">
                <div>
                  <span>Gross Earnings</span>
                  <strong>Rs. {formatAmount(grossEarnings)}</strong>
                </div>
                <div>
                  <span>Total Deductions</span>
                  <strong>Rs. {formatAmount(totalDeductions)}</strong>
                </div>
                <div>
                  <span>Total Net Payable</span>
                  <strong>Rs. {formatAmount(netPay)}</strong>
                </div>
              </div>

              <div className="preview-words">
                Amount in words : <strong>{amountInWords} only</strong>
              </div>
            </div>
          </section>
        ) : null}
        <section className="history-section">
          <div className="calculator-container">
            <h3 className="title-bolder">Saved Payslips</h3>
            <div className="history-grid">
              <div className="history-card">
                <h4>Recent Payslip History</h4>
                {history.length ? (
                  <ul>
                    {history.slice(0, 6).map((item) => (
                      <li key={item.id}>
                        <div>
                          <strong>{item.employeeId}</strong>
                          <span>{item.month}</span>
                        </div>
                        <div className="history-amount">Rs. {formatAmount(item.totals?.netPay || 0)}</div>
                        <button type="button" onClick={() => loadPayslip(item.id)}>
                          Load
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No payslips saved yet.</p>
                )}
              </div>
              <div className="history-card">
                <h4>Saved Employees</h4>
                {employees.length ? (
                  <ul>
                    {employees.slice(0, 6).map((emp) => (
                      <li key={emp.employeeId}>
                        <div>
                          <strong>{emp.name}</strong>
                          <span>ID: {emp.employeeId}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No employee data saved yet.</p>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="payslip-content calculator-container">
          <div className="payslip-description">
            <h2 className="title-bolder">What is a payslip and who receives it ?</h2>
            <p>
              A salary slip or payslip is a document containing a detailed list of the various components of your
              salary along with the specific details of employment. It is issued every month by an employer either in
              the form of a printed hard copy or an electronic copy.
            </p>
            <p>
              A salary slip is only available to salaried employees and your employer is responsible for providing you
              a copy of your payslip every month.
            </p>
          </div>
        </section>

        <section className="payslip-content calculator-container">
          <div className="payslip-description">
            <h2 className="title-bolder">How can you generate payslips with this tool ?</h2>
            <p>
              As the name suggests, using the free payslip generator, you will be able to create and disburse payslips
              to all your employees. The process of generating a payslip is simplified here by following these four
              steps.
            </p>
            <div className="steps-grid">
              <div>
                <h4>Step 1</h4>
                <p>Fill in the basic details about your company i.e. the name, logo, address, etc.,</p>
              </div>
              <div>
                <h4>Step 2</h4>
                <p>
                  Enter your employee's details i.e. the name, ID number, designation, PAN, bank account number, etc.,
                </p>
              </div>
              <div>
                <h4>Step 3</h4>
                <p>Add the income details i.e. Employee's UAN, pay period, earnings, deductions, etc.,</p>
              </div>
              <div>
                <h4>Step 4</h4>
                <p>Select Generate Payslip to download and preview it.</p>
              </div>
            </div>
            <p>You have now successfully generated a payslip for your employee.</p>
          </div>
        </section>
        <section className="payslip-format">
          <div className="payslip-format-container">
            <div className="payslip-format-section">
              <h2 className="title-bolder">Payslip Format</h2>
              <p>A valid payslip usually has the following information:</p>
              <table className="payslip-format-table">
                <tbody>
                  <tr>
                    <td>
                      <span className="label-1">1</span>
                    </td>
                    <td>Company Name, Logo , Address, Payslip Month, and Year</td>
                  </tr>
                  <tr>
                    <td>
                      <span>2</span>
                    </td>
                    <td>Employee Name, Employee ID, Pay Period</td>
                  </tr>
                  <tr>
                    <td>
                      <span>3</span>
                    </td>
                    <td>Total Paid Days, Loss of Pay (LOP) Days, Payment Date</td>
                  </tr>
                  <tr>
                    <td>
                      <span>4</span>
                    </td>
                    <td>List of Earnings and Deductions</td>
                  </tr>
                  <tr>
                    <td>
                      <span>5</span>
                    </td>
                    <td>Employee's Gross and Net Income</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="payslip-generator-image-div">
              <img
                src="https://www.zoho.com/payroll/images/payslip-generator/address-info.png"
                alt="payslip-generator"
              />
            </div>
          </div>
        </section>
        <section className="components-payslip calculator-container">
          <h2 className="title-bolder">What are the components of a Payslip?</h2>
          <p>The two major components of a Payslip are:</p>
          <div className="component-tabs">
            <button
              type="button"
              className={activeComponent === 'earnings' ? 'active' : ''}
              onClick={() => setActiveComponent('earnings')}
            >
              Earnings
            </button>
            <button
              type="button"
              className={activeComponent === 'deductions' ? 'active' : ''}
              onClick={() => setActiveComponent('deductions')}
            >
              Deductions
            </button>
          </div>
          {activeComponent === 'earnings' ? (
            <div className="component-list">
              <h4>Basic salary</h4>
              <p>
                This is the primary component of your employee's salary and also acts as the foundation upon which
                other components are calculated. For eg: 12% of the basic pay is usually the PF.
              </p>
              <h4>Dearness Allowance (DA)</h4>
              <p>
                Calculated as a percentage of your basic pay, DA is given to offset the impact of inflation. It is
                completely taxable and need to be declared while ITR filing. This payslip component is typically only
                for government employees.
              </p>
              <h4>House Rent Allowance (HRA)</h4>
              <p>
                It is an allowance to help people pay their house rent. The amount of HRA depends on the location and
                ranges between 40%-50% of basic pay. You can claim a part of the HRA as a tax deduction, and need to be
                declared while ITR filing.
              </p>
              <h4>Performance and Special Allowance</h4>
              <p>This is given to encourage employees for a better performance. This component is completely taxable.</p>
              <h4>Other Allowance</h4>
              <p>
                This comprises the various additional allowances paid by an employer for any reason. An employer may
                categorize such allowances under a specific head or group them as 'Other Allowances'.
              </p>
            </div>
          ) : (
            <div className="component-list">
              <h4>Provident Fund</h4>
              <p>
                A statutory retirement savings scheme where both employer and employee contribute a percentage of the
                basic salary.
              </p>
              <h4>Professional Tax</h4>
              <p>
                A state-level tax deducted by the employer from an employee's salary, subject to statutory limits.
              </p>
              <h4>Income Tax</h4>
              <p>
                The tax deducted at source based on the employee's taxable income as per the applicable tax slab.
              </p>
              <h4>Other Deductions</h4>
              <p>
                These include any additional deductions such as loan repayments, insurance premiums, or voluntary
                contributions.
              </p>
            </div>
          )}
        </section>
        <section className="significance-of-payslip">
          <div className="calculator-container">
            <h2 className="title-bolder">What is the significance of a Payslip?</h2>
            <div className="significances-container">
              <div className="significance-contents">
                <h4>Income Tax Planning</h4>
                <p>
                  A salary typically comprises of various components such as Basic, HRA etc which might have different
                  tax treatments. Knowing the value of separate components can form the basis for maximizing your income
                  tax savings for the applicable financial year.
                </p>
              </div>
              <div className="significance-contents">
                <h4>Proof of employment</h4>
                <p>
                  This document serves as a legal proof of employment. While applying for visa or to executive programs
                  at various universities, you may have to submit copies of your payslip, as a proof of your last drawn
                  salary and designation.
                </p>
              </div>
              <div className="significance-contents">
                <h4>To avail loans/ credit card</h4>
                <p>
                  Your payslip contains details of your monthly income which is a key factor that determines your
                  ability to meet your debt obligations. Thus, your salary slip is important while applying for credit
                  card, loan, mortgage and other borrowings.
                </p>
              </div>
              <div className="significance-contents">
                <h4>For seeking further employment</h4>
                <p>
                  Knowledge about the various components of your salary slip can help you assess other job offers.
                  Moreover, it forms the basis of salary negotiations when applying for a new job.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section className="faq-section calculator-container">
          <h2 className="faq-header">Frequently Asked Questions</h2>
          {faqItems.map((item, index) => (
            <div className="faq" key={item.question}>
              <button
                className="faq-toggle"
                type="button"
                onClick={() => setActiveFaq(activeFaq === index ? null : index)}
              >
                {activeFaq === index ? '-' : '+'}
              </button>
              <div className="faq-content">
                <div className="question">{item.question}</div>
                <div className={`answer ${activeFaq === index ? 'show' : ''}`}>{item.answer}</div>
              </div>
            </div>
          ))}
        </section>

        <section className="explore-payroll-section">
          <div className="calculator-container">
            <h2 className="header-text">Meet more of your payroll needs end-to-end with Zoho Payroll.</h2>
            <a className="button-primary" href="https://www.zoho.com/in/payroll" target="_blank" rel="noreferrer">
              EXPLORE ZOHO PAYROLL
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="calculator-container">
          <p className="disclaimer">(c) 2026, Zoho Corporation Pvt. Ltd. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
