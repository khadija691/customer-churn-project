from pathlib import Path

import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

MODEL_PATH = "model/churn_model.pkl"

model = joblib.load(MODEL_PATH)

# ---------------------------------------------------------
# APP
# ---------------------------------------------------------

app = FastAPI(
    title="Customer Churn Prediction API",
    description="FastAPI backend for Customer Churn Prediction and Business Intelligence System",
    version="1.0.0",
)


# ---------------------------------------------------------
# CORS
# ---------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------
# MODEL
# ---------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model" / "churn_model.pkl"

try:
    model = joblib.load(MODEL_PATH)
except Exception as e:
    model = None
    print(f"Model loading error: {e}")


# ---------------------------------------------------------
# TEMPORARY CUSTOMER DATABASE
# ---------------------------------------------------------

customers = [
    {
        "id": 1,
        "customer_id": "CUST-1001",
        "gender": "Female",
        "SeniorCitizen": 0,
        "Partner": "Yes",
        "Dependents": "No",
        "tenure": 12,
        "PhoneService": "Yes",
        "MultipleLines": "No",
        "InternetService": "DSL",
        "OnlineSecurity": "No",
        "OnlineBackup": "Yes",
        "DeviceProtection": "No",
        "TechSupport": "No",
        "StreamingTV": "No",
        "StreamingMovies": "No",
        "contract": "Month-to-month",
        "PaperlessBilling": "Yes",
        "PaymentMethod": "Electronic check",
        "MonthlyCharges": 75.50,
        "TotalCharges": 906.0,
        "churn": "Yes",
    },
    {
        "id": 2,
        "customer_id": "CUST-1002",
        "gender": "Male",
        "SeniorCitizen": 0,
        "Partner": "Yes",
        "Dependents": "Yes",
        "tenure": 36,
        "PhoneService": "Yes",
        "MultipleLines": "Yes",
        "InternetService": "Fiber optic",
        "OnlineSecurity": "Yes",
        "OnlineBackup": "Yes",
        "DeviceProtection": "Yes",
        "TechSupport": "Yes",
        "StreamingTV": "Yes",
        "StreamingMovies": "Yes",
        "contract": "One year",
        "PaperlessBilling": "Yes",
        "PaymentMethod": "Bank transfer (automatic)",
        "MonthlyCharges": 55.25,
        "TotalCharges": 1989.0,
        "churn": "No",
    },
]
class PredictionRequest(BaseModel):
    gender: str
    SeniorCitizen: int
    Partner: str
    Dependents: str
    tenure: int
    PhoneService: str
    MultipleLines: str
    InternetService: str
    OnlineSecurity: str
    OnlineBackup: str
    DeviceProtection: str
    TechSupport: str
    StreamingTV: str
    StreamingMovies: str
    Contract: str
    PaperlessBilling: str
    PaymentMethod: str
    MonthlyCharges: float
    TotalCharges: float
    Customer_Lifetime_Months: float
    Average_Monthly_Spend: float
    Service_Count: int
    Paperless_Billing_Flag: int
    Automatic_Payment_Flag: int
    Short_Tenure_Flag: int
    High_Monthly_Charge_Flag: int
    Customer_Segment: str

# ---------------------------------------------------------
# CUSTOMER SCHEMA
# ---------------------------------------------------------

class Customer(BaseModel):
    customer_id: str
    gender: str
    SeniorCitizen: int = 0
    Partner: str = "No"
    Dependents: str = "No"

    tenure: int

    PhoneService: str = "Yes"
    MultipleLines: str = "No"
    InternetService: str = "DSL"

    OnlineSecurity: str = "No"
    OnlineBackup: str = "No"
    DeviceProtection: str = "No"
    TechSupport: str = "No"

    StreamingTV: str = "No"
    StreamingMovies: str = "No"

    contract: str
    PaperlessBilling: str = "Yes"
    PaymentMethod: str = "Electronic check"

    MonthlyCharges: float
    TotalCharges: float

    churn: str = "No"


# ---------------------------------------------------------
# PREDICTION SCHEMA
# ---------------------------------------------------------

class PredictionRequest(BaseModel):
    customer_id: str
    gender: str
    SeniorCitizen: int = 0
    Partner: str = "No"
    Dependents: str = "No"

    tenure: int

    PhoneService: str = "Yes"
    MultipleLines: str = "No"
    InternetService: str = "DSL"

    OnlineSecurity: str = "No"
    OnlineBackup: str = "No"
    DeviceProtection: str = "No"
    TechSupport: str = "No"

    StreamingTV: str = "No"
    StreamingMovies: str = "No"

    Contract: str
    PaperlessBilling: str = "Yes"
    PaymentMethod: str = "Electronic check"

    MonthlyCharges: float
    TotalCharges: float


# ---------------------------------------------------------
# FEATURE ENGINEERING
# ---------------------------------------------------------

def prepare_prediction_data(data: dict) -> pd.DataFrame:

    tenure = max(float(data["tenure"]), 1)

    monthly_charges = float(data["MonthlyCharges"])
    total_charges = float(data["TotalCharges"])

    service_columns = [
        "PhoneService",
        "MultipleLines",
        "InternetService",
        "OnlineSecurity",
        "OnlineBackup",
        "DeviceProtection",
        "TechSupport",
        "StreamingTV",
        "StreamingMovies",
    ]

    service_count = sum(
        1
        for column in service_columns
        if str(data.get(column, "No")).lower() not in ["no", "none"]
    )

    customer_lifetime_months = tenure

    average_monthly_spend = total_charges / tenure

    paperless_billing_flag = (
        1 if data.get("PaperlessBilling") == "Yes" else 0
    )

    automatic_payment_flag = (
        1
        if "automatic" in str(data.get("PaymentMethod", "")).lower()
        else 0
    )

    short_tenure_flag = 1 if tenure < 12 else 0

    high_monthly_charge_flag = (
        1 if monthly_charges >= 70 else 0
    )

    if tenure < 12:
        customer_segment = "New Customer"
    elif tenure < 36:
        customer_segment = "Growing Customer"
    else:
        customer_segment = "Loyal Customer"

    row = {
        "gender": data["gender"],
        "SeniorCitizen": data["SeniorCitizen"],
        "Partner": data["Partner"],
        "Dependents": data["Dependents"],
        "tenure": data["tenure"],
        "PhoneService": data["PhoneService"],
        "MultipleLines": data["MultipleLines"],
        "InternetService": data["InternetService"],
        "OnlineSecurity": data["OnlineSecurity"],
        "OnlineBackup": data["OnlineBackup"],
        "DeviceProtection": data["DeviceProtection"],
        "TechSupport": data["TechSupport"],
        "StreamingTV": data["StreamingTV"],
        "StreamingMovies": data["StreamingMovies"],
        "Contract": data["Contract"],
        "PaperlessBilling": data["PaperlessBilling"],
        "PaymentMethod": data["PaymentMethod"],
        "MonthlyCharges": monthly_charges,
        "TotalCharges": total_charges,
        "Customer_Lifetime_Months": customer_lifetime_months,
        "Average_Monthly_Spend": average_monthly_spend,
        "Service_Count": service_count,
        "Paperless_Billing_Flag": paperless_billing_flag,
        "Automatic_Payment_Flag": automatic_payment_flag,
        "Short_Tenure_Flag": short_tenure_flag,
        "High_Monthly_Charge_Flag": high_monthly_charge_flag,
        "Customer_Segment": customer_segment,
    }

    return pd.DataFrame([row])


# ---------------------------------------------------------
# ROOT
# ---------------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Customer Churn Prediction API is running",
        "model_loaded": model is not None,
        "endpoints": [
            "/customers",
            "/predict",
            "/docs",
        ],
    }


# ---------------------------------------------------------
# READ CUSTOMERS
# ---------------------------------------------------------

@app.get("/customers")
def get_customers():

    return customers


# ---------------------------------------------------------
# READ SINGLE CUSTOMER
# ---------------------------------------------------------

@app.get("/customers/{customer_id}")
def get_customer(customer_id: int):

    for customer in customers:

        if customer["id"] == customer_id:
            return customer

    raise HTTPException(
        status_code=404,
        detail="Customer not found",
    )


# ---------------------------------------------------------
# CREATE CUSTOMER
# ---------------------------------------------------------

@app.post("/customers")
def create_customer(customer: Customer):

    new_id = max(
        [c["id"] for c in customers],
        default=0,
    ) + 1

    new_customer = {
        "id": new_id,
        **customer.model_dump(),
    }

    customers.append(new_customer)

    return new_customer


# ---------------------------------------------------------
# UPDATE CUSTOMER
# ---------------------------------------------------------

@app.put("/customers/{customer_id}")
def update_customer(
    customer_id: int,
    updated_customer: Customer,
):

    for index, customer in enumerate(customers):

        if customer["id"] == customer_id:

            customers[index] = {
                "id": customer_id,
                **updated_customer.model_dump(),
            }

            return customers[index]

    raise HTTPException(
        status_code=404,
        detail="Customer not found",
    )


# ---------------------------------------------------------
# DELETE CUSTOMER
# ---------------------------------------------------------

@app.delete("/customers/{customer_id}")
def delete_customer(customer_id: int):

    for index, customer in enumerate(customers):

        if customer["id"] == customer_id:

            deleted_customer = customers.pop(index)

            return {
                "message": "Customer deleted successfully",
                "customer": deleted_customer,
            }

    raise HTTPException(
        status_code=404,
        detail="Customer not found",
    )


# ---------------------------------------------------------
# CHURN PREDICTION
# ---------------------------------------------------------

@app.post("/predict")
def predict_churn(customer: PredictionRequest):

    if model is None:

        raise HTTPException(
            status_code=500,
            detail="Churn model could not be loaded.",
        )

    try:

        data = customer.model_dump()

        prediction_data = prepare_prediction_data(data)

        probability = float(
            model.predict_proba(prediction_data)[0][1]
        )

        prediction = int(
            model.predict(prediction_data)[0]
        )

        if probability >= 0.70:
            risk_level = "HIGH"
        elif probability >= 0.40:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        return {
            "customer_id": customer.customer_id,
            "churn_prediction": "Yes" if prediction == 1 else "No",
            "churn_probability": round(probability, 4),
            "churn_percentage": round(probability * 100, 2),
            "risk_level": risk_level,
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}",
        )