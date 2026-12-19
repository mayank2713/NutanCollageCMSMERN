import { useEffect, useId, useRef, useState } from "react";
import {
  fetchPageImages,
  getPublicPageImageUploadUrl,
} from "../../services/pageService";

let editorScriptPromise;
let uploadMessageListenerInstalled = false;
const uploadMessageConfigurations = new Map();

function installUploadMessageListener() {
  if (uploadMessageListenerInstalled) return;
  uploadMessageListenerInstalled = true;
  window.addEventListener("message", (event) => {
    if (!window.CKEDITOR || !event.data) {
      return;
    }
    const config = uploadMessageConfigurations.get(event.data.type);
    if (!config) return;
    let apiOrigin;
    let imageUrl;
    try {
      apiOrigin = new URL(config.uploadUrl, window.location.href).origin;
      imageUrl = new URL(event.data.url);
    } catch {
      return;
    }
    if (
      event.origin !== apiOrigin ||
      !Number.isSafeInteger(event.data.callback) ||
      imageUrl.origin !== apiOrigin ||
      !imageUrl.pathname.startsWith(config.publicPathPrefix)
    ) {
      return;
    }
    window.CKEDITOR.tools.callFunction(event.data.callback, imageUrl.toString());
  });
}

function loadCkEditor() {
  if (window.CKEDITOR) return Promise.resolve(window.CKEDITOR);
  if (!editorScriptPromise) {
    window.CKEDITOR_BASEPATH = "/vendor/ckeditor4/";
    editorScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/ckeditor4/ckeditor.js";
      script.async = true;
      script.onload = () => {
        if (window.CKEDITOR) resolve(window.CKEDITOR);
        else reject(new Error("CKEditor did not initialize."));
      };
      script.onerror = () => reject(new Error("Unable to load the rich text editor."));
      document.head.appendChild(script);
    });
  }
  return editorScriptPromise;
}

function RichTextEditor({
  label,
  value,
  onChange,
  readOnly = false,
  required = true,
  imageUploadUrl = getPublicPageImageUploadUrl(),
  imageUploadMessageType = "cms-page-image-upload",
  imageUploadPathPrefix = "/uploads/pages/",
  fileUploadUrl = imageUploadUrl,
  fileUploadMessageType = imageUploadMessageType,
  fileUploadPathPrefix = imageUploadPathPrefix,
  fetchImages = fetchPageImages,
  fetchFiles,
}) {
  const generatedId = useId();
  const textAreaId = `page-content-${generatedId}`;
  const textAreaRef = useRef(null);
  const editorRef = useRef(null);
  const changeRef = useRef(onChange);
  const initialValueRef = useRef(value);
  const [editorError, setEditorError] = useState("");
  const [editorReady, setEditorReady] = useState(false);
  const [imageBrowserOpen, setImageBrowserOpen] = useState(false);
  const [images, setImages] = useState([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [imageBrowserError, setImageBrowserError] = useState("");
  const [fileBrowserOpen, setFileBrowserOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [fileBrowserError, setFileBrowserError] = useState("");

  useEffect(() => {
    changeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let active = true;
    let editor;
    uploadMessageConfigurations.set(imageUploadMessageType, {
      uploadUrl: imageUploadUrl,
      publicPathPrefix: imageUploadPathPrefix,
    });
    uploadMessageConfigurations.set(fileUploadMessageType, {
      uploadUrl: fileUploadUrl,
      publicPathPrefix: fileUploadPathPrefix,
    });

    loadCkEditor()
      .then((ckeditor) => {
        if (!active || !textAreaRef.current) return;
        editor = ckeditor.replace(textAreaRef.current, {
          toolbar: "Full",
          language: "en",
          width: "100%",
          height: 280,
          allowedContent: true,
          readOnly,
          filebrowserUploadUrl: fileUploadUrl,
          filebrowserImageUploadUrl: imageUploadUrl,
        });
        editor.on("instanceReady", () => {
          installUploadMessageListener();
          setEditorReady(true);
          editorRef.current = editor;
          editor.setData(initialValueRef.current || "");
          editor.setReadOnly(readOnly);
        });
        editor.on("change", () => {
          changeRef.current(editor.getData());
        });
      })
      .catch((error) => {
        if (active) setEditorError(error.message);
      });

    return () => {
      active = false;
      editorRef.current = null;
      if (editor && editor.status !== "destroyed") editor.destroy(true);
    };
  }, [
    imageUploadMessageType,
    imageUploadPathPrefix,
    imageUploadUrl,
    fileUploadMessageType,
    fileUploadPathPrefix,
    fileUploadUrl,
    readOnly,
    textAreaId,
  ]);

  const openImageBrowser = async () => {
    setImageBrowserOpen(true);
    setImagesLoading(true);
    setImageBrowserError("");
    try {
      const response = await fetchImages();
      setImages(response.data.data || []);
    } catch (error) {
      setImageBrowserError(
        error.response?.data?.message || "Unable to load uploaded images."
      );
    } finally {
      setImagesLoading(false);
    }
  };

  const insertImage = (image) => {
    const ckeditor = window.CKEDITOR;
    const editor = editorRef.current;
    if (!ckeditor || !editor) return;
    const element = new ckeditor.dom.element("img", editor.document);
    element.setAttribute("src", image.url);
    element.setAttribute("alt", "");
    editor.insertElement(element);
    setImageBrowserOpen(false);
  };

  const openFileBrowser = async () => {
    if (!fetchFiles) return;
    setFileBrowserOpen(true);
    setFilesLoading(true);
    setFileBrowserError("");
    try {
      const response = await fetchFiles();
      setFiles(response.data.data || []);
    } catch (error) {
      setFileBrowserError(
        error.response?.data?.message || "Unable to load uploaded files."
      );
    } finally {
      setFilesLoading(false);
    }
  };

  const insertFile = (file) => {
    const ckeditor = window.CKEDITOR;
    const editor = editorRef.current;
    if (!ckeditor || !editor) return;
    const element = new ckeditor.dom.element("a", editor.document);
    element.setAttribute("href", file.url);
    element.setText(file.name);
    editor.insertElement(element);
    setFileBrowserOpen(false);
  };

  return (
    <div className="page-editor-field">
      <div className="page-editor-label-row">
        <label htmlFor={textAreaId}>
          {label} {required && <span>*</span>}
        </label>
        {!readOnly && (
          <div className="page-editor-browser-actions">
          <button
            type="button"
            className="page-image-browser-trigger"
            onClick={openImageBrowser}
            disabled={!editorReady}
          >
            Browse Uploaded Images
          </button>
          {fetchFiles && (
            <button
              type="button"
              className="page-image-browser-trigger"
              onClick={openFileBrowser}
              disabled={!editorReady}
            >
              Browse Uploaded Files
            </button>
          )}
          </div>
        )}
      </div>
      {editorError && (
        <p className="page-editor-error" role="alert">
          {editorError}
        </p>
      )}
      <textarea
        id={textAreaId}
        ref={textAreaRef}
        defaultValue={value}
        readOnly={readOnly}
        rows={12}
        onChange={(event) => changeRef.current(event.target.value)}
      />
      <small>Use the editor toolbar to format text, add links, tables, and images.</small>
      {imageBrowserOpen && (
        <div className="page-image-browser-backdrop">
          <section
            className="page-image-browser"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${textAreaId}-image-browser-title`}
          >
            <header>
              <h2 id={`${textAreaId}-image-browser-title`}>Uploaded Images</h2>
              <button type="button" onClick={() => setImageBrowserOpen(false)} aria-label="Close image browser">
                ×
              </button>
            </header>
            {imageBrowserError && <p className="page-editor-error" role="alert">{imageBrowserError}</p>}
            {imagesLoading ? (
              <p role="status">Loading images...</p>
            ) : images.length === 0 ? (
              <p>No uploaded images are available yet. Upload an image using the editor toolbar.</p>
            ) : (
              <div className="page-image-browser-grid">
                {images.map((image) => (
                  <button
                    type="button"
                    key={image.name}
                    onClick={() => insertImage(image)}
                    title={`Insert ${image.name}`}
                  >
                    <img src={image.url} alt="" loading="lazy" />
                    <span>{image.name}</span>
                  </button>
                ))}
              </div>
            )}
            {fileBrowserOpen && (
              <div className="page-image-browser-backdrop">
                <section
                  className="page-image-browser"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={`${textAreaId}-file-browser-title`}
                >
                  <header>
                    <h2 id={`${textAreaId}-file-browser-title`}>Uploaded Files</h2>
                    <button type="button" onClick={() => setFileBrowserOpen(false)} aria-label="Close file browser">
                      ×
                    </button>
                  </header>
                  {fileBrowserError && <p className="page-editor-error" role="alert">{fileBrowserError}</p>}
                  {filesLoading ? (
                    <p role="status">Loading files...</p>
                  ) : files.length === 0 ? (
                    <p>No uploaded files are available yet. Upload a file using the editor toolbar.</p>
                  ) : (
                    <div className="page-file-browser-list">
                      {files.map((file) => (
                        <button
                          type="button"
                          key={file.name}
                          onClick={() => insertFile(file)}
                          title={`Insert link to ${file.name}`}
                        >
                          {file.name}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default RichTextEditor;
