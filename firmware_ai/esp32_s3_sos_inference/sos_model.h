/*
 * Smart SOS Gesture Wristband — Auto-Generated TinyML Model (Random Forest)
 * Generated at : 2026-12-06 01:23:22
 * Model Version: rf_v1.0
 * Trees        : 10 | Total Nodes: 330
 * Features     : 38 (harus cocok dengan sos_features.h)
 * Target       : ESP32-S3 SuperMini (Zero-Dependency Pure C++)
 */

#ifndef SOS_MODEL_H
#define SOS_MODEL_H

#define SOS_MODEL_VERSION  "rf_v1.0"
#define SOS_NUM_TREES      10
#define SOS_PROB_THRESHOLD 0.5230f

static inline float _sos_tree_0(const float* f) {
    if (f[22] <= 55.04617f) {
        if (f[21] <= 195.82f) {
            if (f[31] <= 480.0251f) {
                if (f[37] <= 21.32882f) {
                    if (f[30] <= 29.22019f) {
                        return 0.0f;
                    } else {
                        if (f[16] <= 97.555f) {
                            return 0.0f;
                        } else {
                            return 0.8333333f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                if (f[17] <= 34.01505f) {
                    return 0.9375f;
                } else {
                    return 0.5714286f;
                }
            }
        } else {
            if (f[30] <= 152.1429f) {
                return 0.0f;
            } else {
                return 1.0f;
            }
        }
    } else {
        if (f[7] <= 0.4501308f) {
            if (f[32] <= 239.8651f) {
                if (f[28] <= 0.9729393f) {
                    if (f[12] <= 66.02306f) {
                        return 0.0f;
                    } else {
                        return 0.8f;
                    }
                } else {
                    if (f[35] <= 347.5331f) {
                        return 0.0f;
                    } else {
                        if (f[12] <= 106.2558f) {
                            return 0.0f;
                        } else {
                            return 0.6f;
                        }
                    }
                }
            } else {
                if (f[13] <= 0.1060606f) {
                    if (f[26] <= 1.546585f) {
                        return 0.0f;
                    } else {
                        if (f[31] <= 557.9142f) {
                            return 0.6904762f;
                        } else {
                            return 1.0f;
                        }
                    }
                } else {
                    if (f[0] <= -0.74023f) {
                        return 0.7142857f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[11] <= 744.035f) {
                return 0.0f;
            } else {
                if (f[13] <= 0.04545454f) {
                    return 0.9310345f;
                } else {
                    if (f[32] <= 260.7245f) {
                        return 0.9285714f;
                    } else {
                        if (f[7] <= 0.4799298f) {
                            return 0.9210526f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            }
        }
    }
}

static inline float _sos_tree_1(const float* f) {
    if (f[30] <= 152.527f) {
        if (f[26] <= 0.9774336f) {
            if (f[25] <= 0.009286737f) {
                return 0.0f;
            } else {
                return 0.8f;
            }
        } else {
            if (f[3] <= 0.631215f) {
                if (f[19] <= -50.45025f) {
                    return 0.5714286f;
                } else {
                    if (f[36] <= 2.219323f) {
                        if (f[36] <= 2.116706f) {
                            return 0.0f;
                        } else {
                            return 0.8333333f;
                        }
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[34] <= 36.78882f) {
                    if (f[33] <= 746.5354f) {
                        return 0.0f;
                    } else {
                        return 0.6363636f;
                    }
                } else {
                    return 0.9333333f;
                }
            }
        }
    } else {
        if (f[10] <= 207.5071f) {
            if (f[32] <= 236.047f) {
                return 0.9333333f;
            } else {
                return 0.0f;
            }
        } else {
            if (f[12] <= 369.79f) {
                if (f[34] <= 34.59174f) {
                    return 0.8181818f;
                } else {
                    if (f[23] <= 0.1565657f) {
                        if (f[30] <= 159.3657f) {
                            return 0.9333333f;
                        } else {
                            return 1.0f;
                        }
                    } else {
                        if (f[0] <= -0.459595f) {
                            return 0.9f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            } else {
                return 0.9230769f;
            }
        }
    }
}

static inline float _sos_tree_2(const float* f) {
    if (f[12] <= 187.3215f) {
        if (f[16] <= 542.405f) {
            if (f[28] <= 0.9440411f) {
                if (f[30] <= 26.23214f) {
                    return 0.0f;
                } else {
                    if (f[2] <= 0.477f) {
                        return 1.0f;
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[10] <= 89.17729f) {
                    return 0.0f;
                } else {
                    if (f[20] <= 19.75023f) {
                        return 0.7777778f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[29] <= 146.2884f) {
                return 0.75f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[25] <= 0.1380996f) {
            return 0.0f;
        } else {
            if (f[13] <= 0.2222222f) {
                if (f[0] <= 0.839705f) {
                    if (f[12] <= 204.0963f) {
                        if (f[18] <= 0.07575757f) {
                            return 0.9130435f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        if (f[20] <= 66.97948f) {
                            return 0.9534884f;
                        } else {
                            return 0.9939289f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.0f;
            }
        }
    }
}

static inline float _sos_tree_3(const float* f) {
    if (f[12] <= 200.7635f) {
        if (f[33] <= 1073.668f) {
            if (f[7] <= 0.03215006f) {
                if (f[5] <= 0.42f) {
                    return 0.0f;
                } else {
                    return 0.8888889f;
                }
            } else {
                if (f[19] <= 50.47685f) {
                    if (f[31] <= 521.294f) {
                        return 0.0f;
                    } else {
                        if (f[20] <= 34.71885f) {
                            return 0.6f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    return 0.4285714f;
                }
            }
        } else {
            if (f[17] <= 44.63585f) {
                return 0.0f;
            } else {
                return 0.8125f;
            }
        }
    } else {
        if (f[10] <= 234.6575f) {
            if (f[0] <= 0.5695901f) {
                if (f[13] <= 0.1212121f) {
                    if (f[30] <= 153.9632f) {
                        return 0.7272727f;
                    } else {
                        return 1.0f;
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.0f;
            }
        } else {
            if (f[23] <= 0.2373737f) {
                if (f[0] <= 0.8598599f) {
                    if (f[8] <= 1.285f) {
                        if (f[15] <= 40.64524f) {
                            return 1.0f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        if (f[30] <= 156.4297f) {
                            return 0.0f;
                        } else {
                            return 0.9992395f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.6666667f;
            }
        }
    }
}

static inline float _sos_tree_4(const float* f) {
    if (f[32] <= 217.731f) {
        if (f[30] <= 129.3797f) {
            if (f[28] <= 0.9440622f) {
                if (f[31] <= 151.4277f) {
                    return 0.0f;
                } else {
                    if (f[21] <= 141.455f) {
                        return 1.0f;
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[10] <= 89.17729f) {
                    return 0.0f;
                } else {
                    if (f[34] <= 16.7259f) {
                        return 0.625f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[26] <= 1.584323f) {
                return 0.9565217f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[31] <= 480.3799f) {
            if (f[8] <= 1.686f) {
                return 0.0f;
            } else {
                return 0.6f;
            }
        } else {
            if (f[0] <= 0.8494699f) {
                if (f[10] <= 194.7265f) {
                    return 0.0f;
                } else {
                    if (f[8] <= 1.34f) {
                        if (f[23] <= 0.0959596f) {
                            return 0.9090909f;
                        } else {
                            return 0.2857143f;
                        }
                    } else {
                        if (f[13] <= 0.04545454f) {
                            return 0.9375f;
                        } else {
                            return 0.9938128f;
                        }
                    }
                }
            } else {
                return 0.0f;
            }
        }
    }
}

static inline float _sos_tree_5(const float* f) {
    if (f[11] <= 784.075f) {
        if (f[31] <= 508.5496f) {
            if (f[0] <= -0.274185f) {
                if (f[33] <= 865.1121f) {
                    if (f[36] <= 2.22076f) {
                        if (f[23] <= 0.04545454f) {
                            return 0.75f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    return 0.8333333f;
                }
            } else {
                return 0.0f;
            }
        } else {
            if (f[12] <= 114.0677f) {
                return 1.0f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[12] <= 187.8383f) {
            return 0.0f;
        } else {
            if (f[10] <= 266.8889f) {
                if (f[36] <= 16.39053f) {
                    if (f[34] <= 68.12381f) {
                        if (f[31] <= 460.463f) {
                            return 0.0f;
                        } else {
                            return 0.9760766f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    if (f[8] <= 2.081f) {
                        return 0.0f;
                    } else {
                        return 0.6666667f;
                    }
                }
            } else {
                if (f[7] <= 0.2939765f) {
                    return 0.0f;
                } else {
                    if (f[30] <= 166.5465f) {
                        return 0.6153846f;
                    } else {
                        if (f[7] <= 0.46478f) {
                            return 0.9818182f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            }
        }
    }
}

static inline float _sos_tree_6(const float* f) {
    if (f[11] <= 850.53f) {
        if (f[7] <= 0.4191958f) {
            if (f[37] <= 28.0869f) {
                if (f[9] <= 38.8842f) {
                    if (f[19] <= -6.0071f) {
                        if (f[19] <= -6.4224f) {
                            return 0.0f;
                        } else {
                            return 0.9230769f;
                        }
                    } else {
                        if (f[27] <= 0.6106005f) {
                            return 0.2142857f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    return 0.6666667f;
                }
            } else {
                return 0.0f;
            }
        } else {
            if (f[32] <= 178.4944f) {
                return 0.0f;
            } else {
                if (f[27] <= 0.5090754f) {
                    return 0.0f;
                } else {
                    if (f[17] <= 116.8891f) {
                        return 1.0f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        }
    } else {
        if (f[0] <= 0.839705f) {
            if (f[13] <= 0.2222222f) {
                if (f[10] <= 201.1048f) {
                    if (f[25] <= 0.1958862f) {
                        return 0.6666667f;
                    } else {
                        return 0.0f;
                    }
                } else {
                    if (f[11] <= 940.41f) {
                        if (f[33] <= 856.4521f) {
                            return 0.0f;
                        } else {
                            return 0.96875f;
                        }
                    } else {
                        if (f[30] <= 151.3401f) {
                            return 0.0f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            } else {
                return 0.0f;
            }
        } else {
            return 0.0f;
        }
    }
}

static inline float _sos_tree_7(const float* f) {
    if (f[11] <= 858.205f) {
        if (f[10] <= 197.7736f) {
            if (f[31] <= 501.8389f) {
                if (f[24] <= 0.9348378f) {
                    if (f[27] <= 0.7201089f) {
                        return 0.0f;
                    } else {
                        return 0.7777778f;
                    }
                } else {
                    if (f[19] <= -6.23545f) {
                        if (f[8] <= 0.229f) {
                            return 0.6f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[29] <= 86.23543f) {
                    return 0.9230769f;
                } else {
                    if (f[4] <= 0.2723446f) {
                        return 0.6666667f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[18] <= 0.07575757f) {
                return 0.9375f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[0] <= 0.839705f) {
            if (f[12] <= 186.7238f) {
                return 0.0f;
            } else {
                if (f[30] <= 151.3401f) {
                    return 0.0f;
                } else {
                    if (f[12] <= 374.4571f) {
                        if (f[0] <= -0.84197f) {
                            return 0.9428571f;
                        } else {
                            return 0.9977612f;
                        }
                    } else {
                        return 0.75f;
                    }
                }
            }
        } else {
            return 0.0f;
        }
    }
}

static inline float _sos_tree_8(const float* f) {
    if (f[30] <= 151.8988f) {
        if (f[33] <= 1095.123f) {
            if (f[36] <= 25.08077f) {
                if (f[29] <= 14.39537f) {
                    if (f[17] <= 10.75186f) {
                        return 0.0f;
                    } else {
                        if (f[31] <= 49.15178f) {
                            return 0.0f;
                        } else {
                            return 0.9090909f;
                        }
                    }
                } else {
                    if (f[10] <= 89.16633f) {
                        return 0.0f;
                    } else {
                        if (f[26] <= 1.260338f) {
                            return 0.3333333f;
                        } else {
                            return 0.0f;
                        }
                    }
                }
            } else {
                if (f[19] <= 35.1018f) {
                    return 0.0f;
                } else {
                    return 0.8f;
                }
            }
        } else {
            if (f[20] <= 35.87353f) {
                return 0.952381f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[18] <= 0.04545454f) {
            return 0.7f;
        } else {
            if (f[25] <= 0.1685707f) {
                return 0.7857143f;
            } else {
                if (f[7] <= 0.4799298f) {
                    if (f[25] <= 0.3587827f) {
                        if (f[3] <= -0.07082999f) {
                            return 1.0f;
                        } else {
                            return 0.9382716f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    return 1.0f;
                }
            }
        }
    }
}

static inline float _sos_tree_9(const float* f) {
    if (f[11] <= 852.245f) {
        if (f[31] <= 461.0143f) {
            if (f[9] <= 53.71f) {
                if (f[7] <= 0.03215006f) {
                    if (f[31] <= 70.63969f) {
                        return 0.0f;
                    } else {
                        return 0.8181818f;
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.7142857f;
            }
        } else {
            if (f[26] <= 1.565043f) {
                if (f[9] <= -12.13685f) {
                    return 0.0f;
                } else {
                    if (f[5] <= 1.173f) {
                        return 1.0f;
                    } else {
                        return 0.5555556f;
                    }
                }
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[30] <= 152.527f) {
            return 0.0f;
        } else {
            if (f[34] <= 27.94488f) {
                return 0.0f;
            } else {
                if (f[10] <= 200.6119f) {
                    return 0.4f;
                } else {
                    if (f[23] <= 0.2171717f) {
                        if (f[26] <= 1.451756f) {
                            return 0.9166667f;
                        } else {
                            return 0.9985075f;
                        }
                    } else {
                        return 0.7333333f;
                    }
                }
            }
        }
    }
}

/* Mengembalikan probabilitas kelas SOS dalam rentang [0.0, 1.0]. */
static inline float sos_predict_proba(const float* f) {
    float sum = 0.0f;
    sum += _sos_tree_0(f);
    sum += _sos_tree_1(f);
    sum += _sos_tree_2(f);
    sum += _sos_tree_3(f);
    sum += _sos_tree_4(f);
    sum += _sos_tree_5(f);
    sum += _sos_tree_6(f);
    sum += _sos_tree_7(f);
    sum += _sos_tree_8(f);
    sum += _sos_tree_9(f);
    return sum / 10.0f;
}

/* Mengembalikan 1 jika SOS terdeteksi (proba >= SOS_PROB_THRESHOLD), else 0. */
static inline int sos_predict(const float* f) {
    return (sos_predict_proba(f) >= SOS_PROB_THRESHOLD) ? 1 : 0;
}

#endif  // SOS_MODEL_H
