import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import logger from './logger.js';

class AzureAvatarService {
  constructor() {
    this.speechConfig = null;
    this.avatarConfig = null;
    this.initialize();
  }

  initialize() {
    try {
      const speechKey = process.env.AZURE_SPEECH_KEY;
      const speechRegion = process.env.AZURE_SPEECH_REGION;

      if (!speechKey || !speechRegion) {
        throw new Error('Azure Speech credentials not configured');
      }

      // Configure speech service
      this.speechConfig = sdk.SpeechConfig.fromSubscription(speechKey, speechRegion);
      this.speechConfig.speechSynthesisVoiceName = 'en-US-JennyNeural'; // High-quality neural voice

      // Configure avatar settings
      this.avatarConfig = {
        character: process.env.AZURE_AVATAR_CHARACTER || 'lisa',
        style: process.env.AZURE_AVATAR_STYLE || 'casual',
        videoFormat: sdk.AvatarVideoFormat.Mp4,
        videoCodec: 'h264',
        videoBitrate: 2000000,
        backgroundColor: '#FFFFFF00', // Transparent background
      };

      logger.info('Azure Avatar TTS service initialized');
    } catch (error) {
      logger.error('Failed to initialize Azure Avatar service:', error);
      throw error;
    }
  }

  /**
   * Get Azure Speech token for client-side SDK
   */
  async getToken() {
    try {
      const tokenObj = await this.speechConfig.getAuthorizationToken();
      return {
        token: tokenObj,
        region: process.env.AZURE_SPEECH_REGION,
      };
    } catch (error) {
      logger.error('Failed to get Azure Speech token:', error);
      throw error;
    }
  }

  /**
   * Synthesize speech with avatar (server-side)
   */
  async synthesizeSpeechWithAvatar(text, outputStream) {
    return new Promise((resolve, reject) => {
      try {
        const audioConfig = sdk.AudioConfig.fromStreamOutput(outputStream);
        const synthesizer = new sdk.SpeechSynthesizer(this.speechConfig, audioConfig);

        // Create SSML with avatar configuration
        const ssml = this.createSSML(text);

        synthesizer.speakSsmlAsync(
          ssml,
          (result) => {
            if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
              logger.info('Avatar speech synthesis completed');
              synthesizer.close();
              resolve(result);
            } else {
              const error = `Speech synthesis failed: ${result.errorDetails}`;
              logger.error(error);
              synthesizer.close();
              reject(new Error(error));
            }
          },
          (error) => {
            logger.error('Avatar synthesis error:', error);
            synthesizer.close();
            reject(error);
          }
        );
      } catch (error) {
        logger.error('Avatar synthesis exception:', error);
        reject(error);
      }
    });
  }

  /**
   * Create SSML with prosody and expression controls
   */
  createSSML(text, options = {}) {
    const {
      rate = '1.0',
      pitch = '0%',
      emotion = 'friendly',
    } = options;

    return `
      <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis"
             xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="en-US">
        <voice name="en-US-JennyNeural">
          <mstts:express-as style="${emotion}">
            <prosody rate="${rate}" pitch="${pitch}">
              ${this.escapeXml(text)}
            </prosody>
          </mstts:express-as>
        </voice>
      </speak>
    `;
  }

  /**
   * Escape XML special characters
   */
  escapeXml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Speech recognition (Speech-to-Text)
   */
  async recognizeSpeech(audioStream) {
    return new Promise((resolve, reject) => {
      try {
        const audioConfig = sdk.AudioConfig.fromStreamInput(audioStream);
        const recognizer = new sdk.SpeechRecognizer(this.speechConfig, audioConfig);

        recognizer.recognizeOnceAsync(
          (result) => {
            if (result.reason === sdk.ResultReason.RecognizedSpeech) {
              logger.info('Speech recognized:', result.text);
              recognizer.close();
              resolve(result.text);
            } else {
              const error = `Speech recognition failed: ${result.errorDetails}`;
              logger.error(error);
              recognizer.close();
              reject(new Error(error));
            }
          },
          (error) => {
            logger.error('Speech recognition error:', error);
            recognizer.close();
            reject(error);
          }
        );
      } catch (error) {
        logger.error('Speech recognition exception:', error);
        reject(error);
      }
    });
  }

  /**
   * Get avatar configuration for client-side rendering
   */
  getAvatarConfig() {
    return {
      character: this.avatarConfig.character,
      style: this.avatarConfig.style,
      voice: this.speechConfig.speechSynthesisVoiceName,
      region: process.env.AZURE_SPEECH_REGION,
    };
  }

  /**
   * List available avatar characters
   */
  getAvailableAvatars() {
    return [
      { id: 'lisa', name: 'Lisa', description: 'Professional female avatar' },
      { id: 'anna', name: 'Anna', description: 'Casual female avatar' },
      { id: 'mark', name: 'Mark', description: 'Professional male avatar' },
      { id: 'sam', name: 'Sam', description: 'Casual male avatar' },
    ];
  }

  /**
   * List available voices
   */
  getAvailableVoices() {
    return [
      { id: 'en-US-JennyNeural', name: 'Jenny', gender: 'female', language: 'en-US' },
      { id: 'en-US-GuyNeural', name: 'Guy', gender: 'male', language: 'en-US' },
      { id: 'en-US-AriaNeural', name: 'Aria', gender: 'female', language: 'en-US' },
      { id: 'en-US-DavisNeural', name: 'Davis', gender: 'male', language: 'en-US' },
    ];
  }
}

// Export singleton instance
export default new AzureAvatarService();
