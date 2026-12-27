#pragma once

#include <atomic>
#ifndef __EMSCRIPTEN__
#include <mutex>
#include <thread>
#endif
#include <vector>

namespace kendall {

class AudioEngine {
public:
    AudioEngine();
    ~AudioEngine();

    AudioEngine(const AudioEngine&) = delete;
    AudioEngine& operator=(const AudioEngine&) = delete;

    void start();
    void stop();

    void setMuted(bool muted);
    bool isMuted() const { return m_muted.load(); }
    void toggleMute() { setMuted(!isMuted()); }

    void setMusicFast(bool fast) { m_fastTempo.store(fast); }

    void playClick();
    void playCountdownBeep(bool isGo);
    void playBoost();
    void playDash();
    void playFinish(bool newRecord);

#ifdef __EMSCRIPTEN__
    void renderSamples(float* out, int frames, float sampleRate);
#endif

private:
    struct Voice {
        float freq = 440.0f;
        float freqEnd = 440.0f;
        float phase = 0.0f;
        float age = 0.0f;
        float duration = 0.15f;
        float volume = 0.2f;
        int waveType = 0; // 0 = sine, 1 = triangle, 2 = bright pluck
    };

    void addVoice(float freqStart, float freqEnd, float dur, float vol, int waveType, float delaySec = 0.0f);
    void audioLoop();

    std::atomic<bool> m_running{ false };
    std::atomic<bool> m_muted{ false };
    std::atomic<bool> m_fastTempo{ false };
#ifndef __EMSCRIPTEN__
    std::thread m_thread;
    std::mutex m_voiceMutex;
#else
    double m_stepTimer = 0.0;
    int m_stepIdx = 0;
    float m_leadPhase = 0.0f, m_leadFreq = 440.0f, m_leadEnv = 0.0f;
    float m_bassPhase = 0.0f, m_bassFreq = 110.0f, m_bassEnv = 0.0f;
#endif
    std::vector<Voice> m_voices;
};

} // namespace kendall
