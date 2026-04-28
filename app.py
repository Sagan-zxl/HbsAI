import streamlit as st
import chromadb
import pandas as pd

# 连接 Docker 上的 Chroma
client = chromadb.HttpClient(host="localhost", port=8000)

st.set_page_config(page_title="Chroma 表格查看器", layout="wide")
st.title("📊 Chroma 向量数据 - 纯表格视图")

# 获取所有集合
collections = client.list_collections()
collection_names = [c.name for c in collections]

if not collection_names:
    st.warning("暂无集合")
else:
    # 选择集合
    selected = st.selectbox("选择集合", collection_names)
    coll = client.get_collection(selected)

    # 获取全部数据
    data = coll.get(include=["documents", "metadatas", "embeddings"])

    # 组装成表格 DataFrame
    df = pd.DataFrame({
        "ID": data["ids"],
        "文本": data["documents"],
        "元数据": [str(m) for m in data["metadatas"]],
        "向量长度": [len(v) for v in data["embeddings"]],
        "向量前10位": [str(v[:10]) for v in data["embeddings"]]
    })

    # 显示纯表格
    st.subheader("📄 数据表格（一条一行）")
    st.dataframe(df, use_container_width=True, height=500)