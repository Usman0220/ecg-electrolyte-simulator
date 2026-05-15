import streamlit as st
import numpy as np
import plotly.graph_objects as go

st.set_page_config(
    page_title="ECG Electrolyte Simulator",
    page_icon="⚡",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS for medical theme
st.markdown("""
    <style>
    .main {
        background-color: #0a0a0c;
        color: #f0f0f0;
    }
    .stSlider > div > div > div > div {
        background-color: #00ff88;
    }
    .normal-box {
        padding: 1rem;
        border-radius: 0.5rem;
        background-color: rgba(80, 250, 123, 0.1);
        border: 1px solid #50fa7b;
    }
    .warning-box {
        padding: 1rem;
        border-radius: 0.5rem;
        background-color: rgba(255, 184, 108, 0.1);
        border: 1px solid #ffb86c;
    }
    .danger-box {
        padding: 1rem;
        border-radius: 0.5rem;
        background-color: rgba(255, 77, 77, 0.1);
        border: 1px solid #ff4d4d;
    }
    </style>
    """, unsafe_allow_html=True)

st.title("⚡ ECG Electrolyte Simulator")
st.write("Visualize how electrolyte imbalances morph the cardiac rhythm (Python Version)")

# Sidebar controls
st.sidebar.header("Electrolyte Levels")

k_level = st.sidebar.slider(
    "Potassium (K+) [mmol/L]", 
    min_value=1.0, max_value=9.0, value=4.2, step=0.1,
    help="Normal: 3.5 - 5.0 mmol/L"
)

ca_level = st.sidebar.slider(
    "Calcium (Ca2+) [mg/dL]", 
    min_value=5.0, max_value=15.0, value=9.5, step=0.1,
    help="Normal: 8.5 - 10.5 mg/dL"
)

# Waveform Generation
def generate_ecg(k, ca):
    # Base parameters
    fs = 500  # Sampling frequency
    duration = 3.0  # seconds
    t = np.linspace(0, duration, int(fs * duration))
    ecg = np.zeros_like(t)
    
    # Electrolyte effects
    p_amp = max(0, 0.1 * (1 - max(0, (k - 5.5) / 3)))
    qrs_width_factor = 1 + max(0, (k - 5.5) * 0.5)
    t_amp = 0.2 + (k - 4.2) * 0.2
    st_len_factor = 1 + (9.5 - ca) * 0.2
    u_amp = (3.5 - k) * 0.1 if k < 3.5 else 0
    
    # Simple heartbeat simulation (simplified synthetic ECG)
    bpm = 60
    bps = bpm / 60
    period = 1.0 / bps
    
    for i in range(int(duration / period)):
        start_t = i * period
        
        # P Wave
        p_t = start_t + 0.1
        ecg += p_amp * np.exp(-((t - p_t) / 0.02)**2)
        
        # QRS Complex
        qrs_t = start_t + 0.2
        ecg -= 0.1 * np.exp(-((t - (qrs_t - 0.01)) / (0.005 * qrs_width_factor))**2) # Q
        ecg += 1.0 * np.exp(-((t - qrs_t) / (0.01 * qrs_width_factor))**2) # R
        ecg -= 0.2 * np.exp(-((t - (qrs_t + 0.01)) / (0.005 * qrs_width_factor))**2) # S
        
        # T Wave
        t_wave_t = qrs_t + 0.2 * st_len_factor
        ecg += t_amp * np.exp(-((t - t_wave_t) / 0.04)**2)
        
        # U Wave
        if u_amp > 0:
            u_wave_t = t_wave_t + 0.15
            ecg += u_amp * np.exp(-((t - u_wave_t) / 0.03)**2)
            
    return t, ecg

t, ecg_vals = generate_ecg(k_level, ca_level)

# Plotting
fig = go.Figure()
fig.add_trace(go.Scatter(
    x=t, y=ecg_vals,
    mode='lines',
    line=dict(color='#00ff88', width=3),
    name='ECG'
))

fig.update_layout(
    plot_bgcolor='#16161a',
    paper_bgcolor='#0a0a0c',
    font_color='#f0f0f0',
    xaxis=dict(showgrid=True, gridcolor='rgba(0, 255, 136, 0.1)', title="Time (s)"),
    yaxis=dict(showgrid=True, gridcolor='rgba(0, 255, 136, 0.1)', title="Voltage (mV)"),
    margin=dict(l=20, r=20, t=20, b=20),
    height=400,
    hovermode='x'
)

st.plotly_chart(fig, use_container_width=True)

# Clinical Feedback
col1, col2 = st.columns(2)

with col1:
    st.subheader("Potassium (K+)")
    if k_level > 7.0:
        st.markdown('<div class="danger-box"><strong>Severe Hyperkalemia:</strong> Risk of arrest. Sine wave pattern may emerge.</div>', unsafe_allow_html=True)
    elif k_level > 5.5:
        st.markdown('<div class="warning-box"><strong>Hyperkalemia:</strong> Peaked T-waves, widening QRS.</div>', unsafe_allow_html=True)
    elif k_level < 3.0:
        st.markdown('<div class="danger-box"><strong>Severe Hypokalemia:</strong> Prominent U-waves, ST depression.</div>', unsafe_allow_html=True)
    elif k_level < 3.5:
        st.markdown('<div class="warning-box"><strong>Hypokalemia:</strong> Flattened T-waves, emerging U-waves.</div>', unsafe_allow_html=True)
    else:
        st.markdown('<div class="normal-box"><strong>Normal:</strong> Stable cardiac rhythm.</div>', unsafe_allow_html=True)

with col2:
    st.subheader("Calcium (Ca2+)")
    if ca_level > 12.0:
        st.markdown('<div class="warning-box"><strong>Hypercalcemia:</strong> Shortened ST segment.</div>', unsafe_allow_html=True)
    elif ca_level < 7.0:
        st.markdown('<div class="danger-box"><strong>Severe Hypocalcemia:</strong> Marked QT prolongation.</div>', unsafe_allow_html=True)
    elif ca_level < 8.5:
        st.markdown('<div class="warning-box"><strong>Hypocalcemia:</strong> Prolonged ST segment.</div>', unsafe_allow_html=True)
    else:
        st.markdown('<div class="normal-box"><strong>Normal:</strong> Normal QT interval.</div>', unsafe_allow_html=True)

st.info("Educational Simulation: For instructional purposes only.")
