import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import axios from "axios";

export default function App() {
  const [cidade, setCidade] = useState("");
  const [clima, setClima] = useState(null);
  const [previsao, setPrevisao] = useState([]);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [sugestoes, setSugestoes] = useState([]);

  const API_URL = "http://192.168.0.160:3000/api"; // 🔹 Troque o IP conforme seu backend

  // Buscar sugestões (autocomplete)
  const buscarSugestoes = async (texto) => {
    if (texto.length < 2) {
      setSugestoes([]);
      return;
    }
    try {
      const resp = await axios.get(`${API_URL}/sugestoes`, { params: { q: texto } });
      setSugestoes(resp.data.cidades || []);
    } catch (err) {
      console.error("Erro ao buscar sugestões:", err.response?.data || err.message);
    }
  };

  // handle ao digitar - limpa dados antigos
  const handleCidadeChange = (texto) => {
    setCidade(texto);
    setClima(null);
    setPrevisao([]);
    setErro(null);
    buscarSugestoes(texto);
  };

  // Buscar clima atual (fecha previsão)
  const buscarClima = async () => {
    if (!cidade.trim()) return setErro("Digite o nome de uma cidade.");
    setCarregando(true);
    setErro(null);
    setClima(null);
    setPrevisao([]); // fecha a previsão quando for ver clima atual
    try {
      const resp = await axios.get(`${API_URL}/clima`, { params: { cidade } });
      const data = resp.data;
      const normalized = {
        cidade: data.cidade || cidade,
        temperatura: data.temperatura ?? null,
        descricao: data.clima || "",
        umidade: data.umidade ?? null,
        vento: data.vento || "-",
      };
      setClima(normalized);
    } catch (err) {
      console.error("Erro buscarClima:", err.response?.data || err.message);
      setErro("Erro ao buscar clima atual.");
    } finally {
      setCarregando(false);
    }
  };

  // Buscar previsão (fecha clima atual)
  const buscarPrevisao = async () => {
    if (!cidade.trim()) return setErro("Digite o nome de uma cidade.");
    setCarregando(true);
    setErro(null);
    setPrevisao([]);
    setClima(null); // fecha o card de clima atual quando pedir previsão
    try {
      const resp = await axios.get(`${API_URL}/previsao`, { params: { cidade } });
      const body = resp.data;
      if (!body || !Array.isArray(body.diaria)) throw new Error("Formato inesperado");
      const mapped = body.diaria.map((d) => {
        const min = Number(d.min);
        const max = Number(d.max);
        const tempMedia =
          Number.isFinite(min) && Number.isFinite(max) ? Math.round((min + max) / 2) : null;
        return {
          data: d.data || "",
          min,
          max,
          descricao: d.clima || "",
          tempMedia,
        };
      });
      setPrevisao(mapped);
    } catch (err) {
      console.error("Erro buscarPrevisao:", err.response?.data || err.message);
      setErro("Erro ao buscar previsão.");
    } finally {
      setCarregando(false);
    }
  };

  const getEmojiClima = (descricao = "") => {
    const desc = descricao.toLowerCase();
    if (desc.includes("chuva") || desc.includes("rain")) return "🌧️";
    if (desc.includes("nublado") || desc.includes("cloud")) return "☁️";
    if (desc.includes("limpo") || desc.includes("clear")) return "☀️";
    if (desc.includes("tempestade") || desc.includes("storm")) return "🌩️";
    if (desc.includes("neve") || desc.includes("snow")) return "❄️";
    return "🌤️";
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <Text style={styles.titulo}>☁️ Clima & Previsão</Text>

        <TextInput
          style={styles.input}
          placeholder="Digite uma cidade..."
          placeholderTextColor="#aaa"
          value={cidade}
          onChangeText={handleCidadeChange}
          returnKeyType="search"
          onSubmitEditing={buscarClima}
        />

        {/* sugestões (FlatList vertical) - NÃO está dentro de ScrollView */}
        {sugestoes.length > 0 && (
          <View style={styles.sugestoesContainer}>
            <FlatList
              data={sugestoes}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.sugestaoItem}
                  onPress={() => {
                    // selecionou sugestão: preenche cidade e fecha sugestões + limpa dados antigos
                    setCidade(item.nome);
                    setSugestoes([]);
                    setClima(null);
                    setPrevisao([]);
                    setErro(null);
                  }}
                >
                  <Text style={styles.sugestaoTexto}>
                    {item.nome} {item.estado ? `(${item.estado})` : ""} - {item.pais}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        <View style={styles.botoesContainer}>
          <TouchableOpacity
            style={styles.botao}
            onPress={async () => {
              // Se já estiver visualizando o clima da cidade atual, clicar novamente fecha o card
              if (clima) {
                setClima(null);
                return;
              }
              await buscarClima();
            }}
          >
            <Text style={styles.botaoTexto}>Clima Atual</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.botao, styles.botaoSecundario]}
            onPress={async () => {
              // Se já estiver visualizando a previsão, clicar novamente fecha a previsão
              if (previsao && previsao.length > 0) {
                setPrevisao([]);
                return;
              }
              await buscarPrevisao();
            }}
          >
            <Text style={styles.botaoTexto}>5 Dias</Text>
          </TouchableOpacity>
        </View>

        {carregando && <ActivityIndicator size="large" style={{ marginTop: 20 }} />}

        {erro && <Text style={styles.erro}>{erro}</Text>}

        {/* Card clima atual */}
        {clima && (
          <View style={styles.card}>
            <Text style={styles.cardTitulo}>
              {getEmojiClima(clima.descricao)} Hoje em {clima.cidade}
            </Text>
            <Text style={styles.cardTexto}>🌡️ Temperatura: {clima.temperatura ?? "—"}°C</Text>
            <Text style={styles.cardTexto}>☁️ Clima: {clima.descricao || "—"}</Text>
            <Text style={styles.cardTexto}>💧 Umidade: {clima.umidade ?? "—"}%</Text>
            <Text style={styles.cardTexto}>🌬️ Vento: {clima.vento ?? "—"}</Text>
          </View>
        )}

        {/* Previsão (FlatList horizontal) */}
        {previsao.length > 0 && (
          <View style={{ width: "100%", marginTop: 20 }}>
            <Text style={styles.subtitulo}>📅 Próximos dias</Text>

            <FlatList
              data={previsao}
              keyExtractor={(item, index) => index.toString()}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listaPrevisao}
              renderItem={({ item }) => (
                <View style={styles.previsaoCard}>
                  <Text style={styles.previsaoData}>{item.data}</Text>
                  <Text style={styles.previsaoEmoji}>{getEmojiClima(item.descricao)}</Text>
                  <Text style={styles.previsaoTemp}>
                    {item.tempMedia ?? (item.max ?? "—")}°C
                  </Text>
                  <Text style={styles.previsaoDesc}>{item.descricao || "—"}</Text>
                  <Text style={styles.previsaoMinMax}>
                    Min {item.min ?? "—"}° • Max {item.max ?? "—"}°
                  </Text>
                </View>
              )}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0a0a0a" },
  container: { flex: 1, alignItems: "center", paddingTop: 30, paddingHorizontal: 20 },
  titulo: { fontSize: 28, color: "#fff", fontWeight: "bold", marginBottom: 18 },
  subtitulo: { fontSize: 18, color: "#fff", fontWeight: "600", marginBottom: 12 },
  input: {
    backgroundColor: "#111",
    color: "#fff",
    borderRadius: 10,
    padding: 12,
    width: "100%",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#222",
    marginBottom: 12,
  },
  botoesContainer: { flexDirection: "row", justifyContent: "space-between", width: "100%" },
  botao: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    marginHorizontal: 5,
  },
  botaoSecundario: { backgroundColor: "#34C759" },
  botaoTexto: { color: "#fff", fontWeight: "bold" },
  erro: { color: "#ff5555", marginTop: 10 },
  card: {
    backgroundColor: "#121212",
    padding: 18,
    borderRadius: 14,
    marginTop: 20,
    width: "100%",
    borderColor: "#222",
    borderWidth: 1,
  },
  cardTitulo: { fontSize: 18, color: "#fff", fontWeight: "700", marginBottom: 6 },
  cardTexto: { fontSize: 15, color: "#ccc", marginVertical: 2 },
  listaPrevisao: { paddingRight: 10, paddingTop: 8, paddingBottom: 12 },
  previsaoCard: {
    backgroundColor: "#121212",
    borderRadius: 12,
    padding: 14,
    marginRight: 12,
    alignItems: "center",
    width: 140,
    borderWidth: 1,
    borderColor: "#222",
  },
  previsaoData: { fontSize: 13, color: "#999", marginBottom: 6 },
  previsaoEmoji: { fontSize: 28, marginBottom: 6 },
  previsaoTemp: { fontSize: 20, fontWeight: "700", color: "#fff" },
  previsaoDesc: { fontSize: 13, color: "#bbb", textAlign: "center", marginTop: 4 },
  previsaoMinMax: { fontSize: 12, color: "#888", marginTop: 6 },
  // estilos autocomplete
  sugestoesContainer: {
    backgroundColor: "#1a1a1a",
    width: "100%",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#333",
    marginTop: -8,
    marginBottom: 10,
    maxHeight: 200,
  },
  sugestaoItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  sugestaoTexto: {
    color: "#fff",
    fontSize: 15,
  },
});