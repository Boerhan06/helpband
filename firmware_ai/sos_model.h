/*
 * Smart SOS Gesture Wristband — Auto-Generated TinyML Model (Random Forest)
 * Generated at : 2026-12-13 21:46:21
 * Model Version: rf_v1.0
 * Trees        : 5 | Total Nodes: 211
 * Features     : 38 (harus cocok dengan sos_features.h)
 * Target       : ESP32-S3 SuperMini (Zero-Dependency Pure C++)
 */

#ifndef SOS_MODEL_H
#define SOS_MODEL_H

#define SOS_MODEL_VERSION  "rf_v1.0"
#define SOS_NUM_TREES      5
#define SOS_PROB_THRESHOLD 0.4000f

static inline float _sos_tree_0(const float* f) {
    if (f[22] <= 55.04617f) {
        if (f[21] <= 195.82f) {
            if (f[31] <= 480.0251f) {
                if (f[37] <= 21.32882f) {
                    if (f[30] <= 29.22019f) {
                        return 0.0f;
                    } else {
                        if (f[19] <= -5.728801f) {
                            return 0.9090909f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                if (f[11] <= 806.94f) {
                    if (f[6] <= 0.139775f) {
                        return 0.0f;
                    } else {
                        return 1.0f;
                    }
                } else {
                    return 0.0f;
                }
            }
        } else {
            if (f[7] <= 0.4706315f) {
                return 0.0f;
            } else {
                if (f[32] <= 217.7423f) {
                    return 0.0f;
                } else {
                    if (f[28] <= 1.045421f) {
                        return 0.875f;
                    } else {
                        return 1.0f;
                    }
                }
            }
        }
    } else {
        if (f[12] <= 186.8462f) {
            if (f[28] <= 0.9371176f) {
                if (f[3] <= -0.08627f) {
                    return 0.8571429f;
                } else {
                    return 0.0f;
                }
            } else {
                if (f[21] <= 457.68f) {
                    return 0.0f;
                } else {
                    if (f[3] <= 0.75369f) {
                        return 0.0f;
                    } else {
                        return 0.75f;
                    }
                }
            }
        } else {
            if (f[31] <= 522.5344f) {
                if (f[18] <= 0.0959596f) {
                    if (f[9] <= 33.28565f) {
                        return 0.0f;
                    } else {
                        return 1.0f;
                    }
                } else {
                    return 0.0f;
                }
            } else {
                if (f[10] <= 234.2231f) {
                    if (f[32] <= 247.6887f) {
                        if (f[26] <= 1.51505f) {
                            return 0.75f;
                        } else {
                            return 1.0f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    if (f[25] <= 0.1668382f) {
                        return 0.0f;
                    } else {
                        if (f[31] <= 557.1769f) {
                            if (f[30] <= 156.0191f) {
                                return 0.0f;
                            } else {
                                return 1.0f;
                            }
                        } else {
                            if (f[14] <= 19.37615f) {
                                if (f[10] <= 369.2679f) {
                                    return 0.9991055f;
                                } else {
                                    return 0.75f;
                                }
                            } else {
                                return 0.9f;
                            }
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
            if (f[4] <= 0.06112811f) {
                return 0.0f;
            } else {
                return 0.8888889f;
            }
        } else {
            if (f[3] <= 0.631215f) {
                if (f[19] <= -50.45025f) {
                    return 0.5714286f;
                } else {
                    if (f[36] <= 2.219323f) {
                        if (f[36] <= 2.17889f) {
                            return 0.0f;
                        } else {
                            return 0.9090909f;
                        }
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[34] <= 40.12021f) {
                    if (f[33] <= 746.5354f) {
                        return 0.0f;
                    } else {
                        if (f[24] <= 1.010668f) {
                            return 0.875f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    return 1.0f;
                }
            }
        }
    } else {
        if (f[23] <= 0.2171717f) {
            if (f[12] <= 209.0891f) {
                if (f[30] <= 158.67f) {
                    return 1.0f;
                } else {
                    if (f[2] <= 1.822f) {
                        return 0.0f;
                    } else {
                        return 0.6666667f;
                    }
                }
            } else {
                if (f[30] <= 156.0191f) {
                    return 0.9f;
                } else {
                    if (f[13] <= 0.1767677f) {
                        if (f[29] <= 334.2405f) {
                            return 1.0f;
                        } else {
                            if (f[13] <= 0.1464646f) {
                                return 1.0f;
                            } else {
                                return 0.8571429f;
                            }
                        }
                    } else {
                        if (f[30] <= 212.4013f) {
                            return 0.6f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            }
        } else {
            if (f[12] <= 343.3919f) {
                return 1.0f;
            } else {
                return 0.0f;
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
                    if (f[20] <= 18.1224f) {
                        return 0.875f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[29] <= 131.7761f) {
                return 0.8571429f;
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
                        if (f[18] <= 0.06060606f) {
                            return 1.0f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        if (f[20] <= 66.97948f) {
                            if (f[30] <= 131.3984f) {
                                return 0.0f;
                            } else {
                                if (f[19] <= 17.29595f) {
                                    return 0.9948454f;
                                } else {
                                    return 0.9230769f;
                                }
                            }
                        } else {
                            if (f[30] <= 156.4297f) {
                                return 0.0f;
                            } else {
                                if (f[35] <= 146.2954f) {
                                    return 0.8f;
                                } else {
                                    return 1.0f;
                                }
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
}

static inline float _sos_tree_3(const float* f) {
    if (f[12] <= 200.7635f) {
        if (f[33] <= 1073.668f) {
            if (f[7] <= 0.03215006f) {
                if (f[5] <= 0.463f) {
                    return 0.0f;
                } else {
                    return 1.0f;
                }
            } else {
                if (f[19] <= 50.47685f) {
                    if (f[31] <= 521.294f) {
                        return 0.0f;
                    } else {
                        if (f[20] <= 32.16047f) {
                            return 0.75f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    if (f[11] <= 192.4f) {
                        return 0.0f;
                    } else {
                        return 0.75f;
                    }
                }
            }
        } else {
            if (f[24] <= 0.969816f) {
                return 0.9285714f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[7] <= 0.2032946f) {
            return 0.0f;
        } else {
            if (f[25] <= 0.1378943f) {
                return 0.0f;
            } else {
                if (f[30] <= 152.527f) {
                    if (f[23] <= 0.06565657f) {
                        return 0.8f;
                    } else {
                        return 0.0f;
                    }
                } else {
                    if (f[0] <= 0.8353049f) {
                        if (f[8] <= 0.9935f) {
                            return 0.8571429f;
                        } else {
                            if (f[25] <= 0.1625444f) {
                                return 0.8571429f;
                            } else {
                                if (f[30] <= 156.4297f) {
                                    return 0.6666667f;
                                } else {
                                    return 0.9992658f;
                                }
                            }
                        }
                    } else {
                        return 0.8333333f;
                    }
                }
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
                    if (f[26] <= 1.181725f) {
                        return 0.8333333f;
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
            if (f[8] <= 1.8665f) {
                return 0.0f;
            } else {
                return 0.75f;
            }
        } else {
            if (f[0] <= 0.8494699f) {
                if (f[10] <= 194.7265f) {
                    return 0.0f;
                } else {
                    if (f[8] <= 1.34f) {
                        if (f[23] <= 0.0959596f) {
                            if (f[1] <= 0.1454758f) {
                                return 1.0f;
                            } else {
                                return 0.0f;
                            }
                        } else {
                            if (f[2] <= 0.7040001f) {
                                return 0.8f;
                            } else {
                                return 0.0f;
                            }
                        }
                    } else {
                        if (f[30] <= 156.0191f) {
                            if (f[29] <= 179.0209f) {
                                return 1.0f;
                            } else {
                                return 0.0f;
                            }
                        } else {
                            if (f[32] <= 257.6182f) {
                                if (f[36] <= 11.25273f) {
                                    return 1.0f;
                                } else {
                                    return 0.8571429f;
                                }
                            } else {
                                if (f[29] <= 334.2405f) {
                                    return 1.0f;
                                } else {
                                    return 0.9818182f;
                                }
                            }
                        }
                    }
                }
            } else {
                return 0.0f;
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
    return sum / 5.0f;
}

/* Mengembalikan 1 jika SOS terdeteksi (proba >= SOS_PROB_THRESHOLD), else 0. */
static inline int sos_predict(const float* f) {
    return (sos_predict_proba(f) >= SOS_PROB_THRESHOLD) ? 1 : 0;
}

#endif  // SOS_MODEL_H
